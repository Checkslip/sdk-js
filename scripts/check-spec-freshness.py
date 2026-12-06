#!/usr/bin/env python3
"""ด่าน: สำเนาเอกสารที่ SDK ใช้ สด/เก่า แค่ไหน — แยกสามฝั่ง ไม่ใช่สองฝั่ง

ห้อง sdk ขอรูปนี้มาเอง (h-mx6hklzxd2fdab) หลังวัดได้ว่ามีสามชั้น ไม่ใช่สองชั้น:

  (ก) สำเนา vendor ≠ เอกสารที่เว็บเสิร์ฟสด  ⇒ 🔴 **ของเสียจริง** SDK บรรยาย API คนละตัวกับที่ลูกค้าเรียกได้
  (ข) เอกสารสด ≠ สัญญาบน main             ⇒ ⚠️ **ไม่ใช่ของเสีย** แค่ยังไม่ deploy
      ⇒ ถ้าทำเป็นสีแดง CI จะแดงทุกครั้งที่ห้องอื่นแก้สัญญา แล้วคนจะเลิกอ่าน (เหตุผลของห้อง sdk เอง รับมาตรง ๆ)
  (ค) รายการใน (ข) = **to-do ตอน deploy ลง** ของห้อง sdk ⇒ พิมพ์ออกมาให้วัดได้ ไม่ต้องจำ

🔴 ทำไม (ข) วัดแค่ "รูป" ไม่ใช่เทียบทั้งเอกสาร: เอกสารสดถูกสร้างจาก YAML ด้วยตัวสร้างของ site
   (site/src/lib/contracts/public-spec.ts — clean() ตัดคำบรรยาย/x- ออกและไล่ $ref) ⇒ เทียบดิบ ๆ จะต่างกันทั้งฉบับ
   โดยไม่ได้แปลว่าอะไรเลย · และผมจะ **ไม่เขียนตัวสร้างใหม่** เพราะของซ้ำสองที่คือที่มาของภาพหลอนรอบก่อน
   ⇒ (ข) จึงเทียบเฉพาะสัญญาณที่ตัวสร้างส่งผ่านตรง ๆ: ชื่อ schema · ชื่อ property · รายการ required ·
     และ "ชนิดของรูป" (anyOf / allOf / enum / plain) ซึ่งเป็นตัวที่เคสจริงของ outcome ต่างกันพอดี

รหัสจบ: 0 = สำเนาตรงกับของสด (อาจมีคำเตือน (ข)) · 1 = สำเนาเก่ากว่าของสด = ต้อง regenerate · 2 = วัดไม่ได้
"""
import json, os, sys, urllib.request, urllib.error
from pathlib import Path

LIVE = 'https://checkslip.com/openapi.json'
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36'
SDK_ROOT = Path(os.environ.get('SDK_ROOT', '/home/n2/Desktop/checkslip-sdk'))
# ตั้งทับได้เพื่อให้ CI ของแต่ละรีโปชี้สำเนาของตัวเอง และเพื่อให้ยิงใบคุมได้โดยไม่แตะไฟล์จริง
VENDOR = Path(os.environ.get('SPEC_VENDOR', str(SDK_ROOT / 'checkslip-js' / 'spec' / 'openapi.json')))
# 🔴 ค่าตั้งต้นนี้เป็นพาธบนเครื่องของห้อง qa เท่านั้น · ห้ามพิมพ์มันออกจอ:
# ห้อง sdk เอาด่านนี้เข้า CI ของ sdk-js แล้วพาธเครื่องผมไปโผล่ใน log ของ GitHub Actions ที่คนนอกเปิดอ่านได้
# ⇒ ไม่ใช่ความลับ แต่คนอ่านงงว่าพาธนี้คืออะไรและทำไมต้องมี (sdk h-mx6l0jwca61809)
# ⇒ ถ้าไม่ได้ตั้ง CONTRACTS_DIR ให้บอกว่า "ไม่ได้ตั้ง" ไม่ใช่โชว์ค่าตั้งต้น
CONTRACTS_FROM_ENV = 'CONTRACTS_DIR' in os.environ
CONTRACTS = Path(os.environ.get('CONTRACTS_DIR', '/home/n2/Desktop/checkslip/.tmx-worktrees/qa/contracts'))


def fetch_live():
    req = urllib.request.Request(LIVE)
    req.add_header('user-agent', UA)          # urllib ดิบโดน Cloudflare 1010 (วัดแล้ว 3 ธ.ค.)
    req.add_header('accept', 'application/json')
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())


def ref_name(ref, strict):
    """ชื่อปลายของ $ref · โหมดหลวมตัดคำนำหน้าชื่อบริการออก

    🔴 ตัวสร้างของ site ตั้งชื่อซ้ำแยกเป็น verify.Money / webhook.Money / webhook.Slip เพื่อไม่ให้ชื่อชนกัน
    ในเอกสารฉบับเดียว ⇒ ฝั่ง (ข) ที่เทียบเอกสารที่สร้างแล้วกับ YAML ต้นทาง จะเห็น verify.Money ไม่เท่ากับ
    Money แล้วรายงานว่าต่าง ซึ่ง **ไม่ได้แปลว่าอะไรเลย** (ผมวัดแล้วได้ภาพหลอน 3 จุดจากเรื่องนี้ตรง ๆ)
    ⇒ โหมดหลวมเทียบเฉพาะชื่อหลังจุด · โหมดเข้ม (ก) ไม่ตัด เพราะสองฝั่งออกจากตัวสร้างเดียวกัน ชื่อต้องตรงกันเป๊ะ
    """
    name = ref.split('/')[-1]
    return name if strict else name.rsplit('.', 1)[-1]


def string_facets(node):
    """ขอบของชนิดสตริงที่เทียบได้: pattern + ความยาว · คืน None ถ้าไม่มีเลย

    pm h-mxc294872fc404 สั่งรวม minLength/maxLength เข้ามาด้วย เหตุผลเดียวกับ pattern:
    มันคือขอบของชนิดที่ลูกค้าเขียนโค้ดตาม · และต้องรวมเป็นก้อนเดียว ไม่ใช่คืนแต่ pattern
    เพราะ pattern ที่เหมือนกันจะกลบความยาวที่ต่างกัน (เคส "pattern เท่ากัน แต่ maxLength ต่าง")
    """
    bits = []
    pat = node.get('pattern')
    if isinstance(pat, str):
        bits.append('pattern:' + pat)
    for key in ('minLength', 'maxLength'):
        v = node.get(key)
        # bool เป็น subclass ของ int ⇒ กันไว้ ไม่ให้ True กลายเป็น 1
        if isinstance(v, int) and not isinstance(v, bool):
            bits.append(f'{key}:{v}')
    return 'str[' + ','.join(bits) + ']' if bits else None


def shape(node, strict):
    """ชนิดของรูป · strict=True เติม "ชี้ไป schema ไหน" เข้าไปด้วย

    🔴 ทำไมต้องมีสองระดับ: ฝั่ง (ก) เทียบเอกสารสองฉบับที่ออกจาก **ตัวสร้างเดียวกัน** ⇒ เทียบละเอียดได้
    รวมถึงการย้ายปลาย $ref (ไฟล์จริงเก็บ $ref ไว้ ไม่ได้ inline) · แต่ฝั่ง (ข) เทียบเอกสารที่ถูกสร้างแล้ว
    กับ **YAML ต้นทาง** ซึ่งตัวสร้างไล่ $ref และ clean() ทิ้งของบางอย่าง ⇒ ถ้าเทียบละเอียดเท่ากันจะได้
    ความต่างที่ไม่ได้แปลว่าอะไร = ภาพหลอน ซึ่งเป็นกับดักที่ผมเพิ่งโดนมากับตัววัด optionality รอบแรก
    ⇒ (ข) เทียบเฉพาะสัญญาณที่ทนต่อการแปลง: anyOf / oneOf / allOf / enum / plain
    """
    if not isinstance(node, dict):
        return 'plain'
    if strict and isinstance(node.get('$ref'), str):
        return 'ref:' + ref_name(node['$ref'], strict)
    for key in ('anyOf', 'oneOf', 'allOf'):
        if key in node:
            # 🔴 เทียบ "กิ่ง" ด้วย ไม่ใช่แค่คำว่า anyOf — เคส ApiRequestRecord.channel ของห้อง sdk คือ
            # ของสด anyOf [Channel, null] กับ main anyOf [Channel, สตริงรูปแบบเปิด] ⇒ คำว่า anyOf เหมือนกัน
            # ทั้งสองฝั่ง ตัวเดิมจึงบอกว่า "ไม่ต่าง" ทั้งที่นั่นคือจุดที่ชุดถูกเปิด (เรื่องที่ SDK ต้องแก้ type)
            branches = node[key] if isinstance(node[key], list) else []
            kinds = []
            for b in branches:
                if not isinstance(b, dict):
                    kinds.append('plain'); continue
                if isinstance(b.get('$ref'), str):
                    kinds.append('ref:' + ref_name(b['$ref'], strict))
                elif b.get('type') == 'null' or (isinstance(b.get('type'), list) and 'null' in b.get('type')):
                    kinds.append('null')
                elif string_facets(b) is not None:
                    # กิ่งก็เทียบตัวเต็ม ด้วยเหตุผลเดียวกับตัว schema เอง: 'open-string'
                    # บอกแค่ว่า "กิ่งนี้เป็นสตริงมี pattern" ⇒ pattern ที่เปลี่ยนข้างใน anyOf
                    # ยังมองไม่เห็น ซึ่งคือรูเดียวกันที่ต่ำลงมาหนึ่งชั้น · วัดแล้วว่าไม่เพิ่ม
                    # รายการเลยบนของจริง (96 schema สด + 79 บรรทัด pattern ในสัญญา)
                    kinds.append(string_facets(b))
                elif 'enum' in b:
                    kinds.append('enum')
                else:
                    kinds.append(str(b.get('type') or 'plain'))
            return key + '[' + ','.join(sorted(kinds)) + ']'
    if 'enum' in node:
        members = node['enum']
        if isinstance(members, list):
            # สมาชิกของ enum ส่งผ่านตัวสร้างมาตรง ๆ ⇒ เทียบได้ทั้งสองฝั่ง · ห้อง sdk เจอเคส
            # ApiRequestRecord.channel เพิ่มจาก 2 เป็น 3 คำ ซึ่ง "รูป" เหมือนกันเดิม ⇒ ตัวเดิมมองไม่เห็น
            return 'enum:' + ','.join(sorted(str(m) for m in members))
        return 'enum'
    # 🔴 pattern + ความยาว เทียบตัวเต็ม ไม่ใช่แค่ "มี pattern อยู่": TransRef ของ 0.85.0 กว้างจาก
    # ^[A-Za-z0-9]+$ เป็น ^[A-Za-z0-9][A-Za-z0-9-]{0,63}$ (UOB เขียนชนิดต่อท้ายหลังขีด)
    # ⇒ สองอันนี้เคยได้ 'plain' เท่ากัน ด่านจึงบอกว่า "ไม่ต่าง" ทั้งที่ลูกค้าที่อ่านสำเนาเก่า
    # จะเขียน regex ที่ปฏิเสธ ref ของ UOB ทุกใบ · ใบคุม --self-test ถือเคสนี้ไว้
    #
    # ปลอดภัยกับขา (ข) ด้วย เพราะ pattern เป็นของที่ตัวสร้างส่งผ่านตรง ๆ ไม่ได้แปลงรูป
    # (วัดแล้ว: เอกสารสดที่เสิร์ฟอยู่ยังคง pattern ของทั้ง TransRef และ PackageList
    # .recommended_code ไว้ตรงตัว) ⇒ ไม่เข้าข่าย "ของที่ clean() ตัดทิ้งแล้วเทียบไม่ได้"
    #
    # 🔴 เทียบ "ตัวอักษรตรงกันเป๊ะ" ไม่ได้ normalize regex — และนั่นถูกต้องคนละเหตุผลในสองขา:
    #   ขา (ก) สองฝั่งออกจาก **ตัวสร้างเดียวกัน** ⇒ สะกดเหมือนกันแน่ ⇒ ต่าง = ของต่างจริง
    #   ขา (ข) ฝั่งหนึ่งเป็น YAML ที่คนเขียน ⇒ `^[A-Za-z0-9]+$` กับ `^[0-9A-Za-z]+$`
    #          มีความหมายเท่ากันแต่สะกดต่าง อาจขึ้น ⚠️ โดยไม่ใช่ของเสีย · รับได้เพราะขา (ข)
    #          เป็นคำเตือนไม่ใช่สีแดง · และเอกสารสดวันนี้ใช้ทั้งสองสะกดอยู่จริง
    #          (TransRef=^[A-Za-z0-9]+$ · verify.TransRef=^[0-9A-Za-z]+$)
    # ⇒ ห้าม normalize: การทำให้ regex สองอันที่ต่างกัน "ดูเท่ากัน" คือการซ่อนของจริง
    facets = string_facets(node)
    if facets is not None:
        return facets
    return 'plain'


def schema_signals(schemas, strict):
    """{schema: {'required': set, 'props': {prop: รูป}}}"""
    out = {}
    for name, node in (schemas or {}).items():
        if not isinstance(node, dict):
            continue
        props = node.get('properties') or {}
        out[name] = {
            'required': set(node.get('required') or []),
            'props': {p: shape(v, strict) for p, v in props.items() if isinstance(v, (dict, list))},
            # 🔴 รูปของตัว schema เอง — schema ที่เป็น enum เดี่ยว ๆ (Channel, CheckOutcome, …) ไม่มี properties
            # ⇒ รอบก่อนผมเทียบแต่ properties จึงมองไม่เห็นเลยว่าสมาชิกของ enum เพิ่ม/ลด
            # (ห้อง sdk เจอ ApiRequestRecord.channel เพิ่มจาก 2 เป็น 3 คำ ซึ่งคำพวกนั้นอยู่ใน schema Channel ไม่ใช่ที่ property)
            'self': shape(node, strict),
        }
    return out


def contracts_signals():
    """รวมสัญญาณจาก YAML ทุกใบ **บน main จริง ๆ** · ชื่อซ้ำข้ามไฟล์ที่นิยามไม่ตรงกัน = ข้ามแล้วจดไว้

    🔴 อ่านผ่าน `git show main:<path>` ไม่ใช่อ่านไฟล์ในโฟลเดอร์ทำงาน — รอบแรกผมอ่านโฟลเดอร์ทำงาน
    แล้วด่านรายงาน 0 จุด ทั้งที่รู้อยู่ว่า SlipCheckedData.outcome ต่างกันจริง (main anyOf · ของสด allOf)
    เพราะสาขาผมยังไม่ merge main ใบที่เปลี่ยน ⇒ ป้ายว่า "สัญญาบน main" แต่วัดต้นไม้ของตัวเอง = คำตอบที่
    ดูเขียวโดยไม่ได้ตอบคำถาม · เคสนี้ใช้เป็นใบคุมของด่านนี้ได้เลย: ถ้า outcome ไม่โผล่ ด่านอ่านผิดที่
    """
    import subprocess, yaml
    repo = CONTRACTS.parent
    listing = subprocess.run(['git', '-C', str(repo), 'ls-tree', '-r', '--name-only', 'main', 'contracts/'],
                             capture_output=True, text=True)
    if listing.returncode != 0:
        raise RuntimeError(f'อ่าน main ไม่ได้: {listing.stderr.strip()[:200]}')
    paths = [line for line in listing.stdout.splitlines() if line.endswith('/openapi.yaml')]
    raw = {}
    for rel in sorted(paths):
        blob = subprocess.run(['git', '-C', str(repo), 'show', f'main:{rel}'], capture_output=True, text=True)
        if blob.returncode != 0:
            continue
        doc = yaml.safe_load(blob.stdout) or {}
        raw[rel] = (doc.get('components') or {}).get('schemas') or {}

    # 🔴 ไล่ $ref ข้ามไฟล์ก่อนเทียบ (ห้อง sdk วัดมาให้ h-mx6iazjm00121f):
    # webhook เขียน Party/Bank/DuplicateOf/Money/Slip/SlipSummary เป็นตัวชี้ข้ามไฟล์ไป verify ตรง ๆ
    # (เช่น $ref: '../verify/openapi.yaml#/components/schemas/Party') ⇒ รอบก่อนผมอ่านตัวชี้เป็น "นิยาม
    # ที่มีศูนย์ฟีลด์" แล้วสรุปว่า "ชนกับของ verify" ⇒ หกชื่อถูกข้ามทิ้งทั้งที่ไม่ได้ชนกันเลย
    # ⇒ ผลคือด่านฝั่ง (ข) **รายงานน้อยกว่าความจริง** (ผมได้ 1 จุด ห้อง sdk สร้างเอกสารจาก main เองได้ 9 จุด)
    def resolve(node, rel, seen=()):
        if not (isinstance(node, dict) and isinstance(node.get('$ref'), str)):
            return node
        ref = node['$ref']
        if '#' not in ref:
            return node
        where, frag = ref.split('#', 1)
        name = frag.split('/')[-1]
        target_rel = rel if not where else os.path.normpath(str(Path(rel).parent / where)).replace('\\', '/')
        key = (target_rel, name)
        if key in seen:
            return node
        target = (raw.get(target_rel) or {}).get(name)
        return resolve(target, target_rel, seen + (key,)) if target is not None else node

    merged, clashes = {}, []
    for rel, schemas in raw.items():
        resolved = {name: resolve(node, rel) for name, node in schemas.items()}
        for name, sig in schema_signals(resolved, strict=False).items():
            if name in merged and merged[name] != sig:
                clashes.append(name)
                continue
            merged[name] = sig
    return merged, sorted(set(clashes))


def compare(left, right, left_name, right_name):
    """คืนรายการต่าง เฉพาะ schema ที่ทั้งสองฝั่งมี (schema ที่มีข้างเดียวรายงานแยก)"""
    rows = []
    for name in sorted(set(left) & set(right)):
        l, r = left[name], right[name]
        if l.get('self') != r.get('self'):
            rows.append(f'{name} (ตัว schema เอง) รูปต่างกัน · {left_name}={l.get("self")} · {right_name}={r.get("self")}')
        if l['required'] != r['required']:
            only_l = sorted(l['required'] - r['required'])
            only_r = sorted(r['required'] - l['required'])
            rows.append(f'{name}.required ต่างกัน · มีแต่ใน {left_name}: {only_l or "—"} · มีแต่ใน {right_name}: {only_r or "—"}')
        for prop in sorted(set(l['props']) & set(r['props'])):
            if l['props'][prop] != r['props'][prop]:
                rows.append(f'{name}.{prop} รูปต่างกัน · {left_name}={l["props"][prop]} · {right_name}={r["props"][prop]}')
        for prop in sorted(set(r['props']) - set(l['props'])):
            rows.append(f'{name}.{prop} มีใน {right_name} แต่ไม่มีใน {left_name}')
    return rows



def not_mounted_from_vendor(vendor: dict) -> tuple[set[str], bool]:
    """ชื่อ schema ของ route ที่ **สำเนาเอง** มาร์ก x-not-mounted ไว้ · คืน (ชื่อ, มีมาร์กไหม)

    🔴 ทำไมต้องอ่านจากสำเนา ไม่ใช่จากสัญญาเท่านั้น: ใน CI **ไม่มีรีโปหลัก** ⇒ ตัวอ่าน
    สัญญาคืนเซตว่าง ⇒ สาม schema ของ exports ขึ้นแดงทั้งที่ถูกต้อง ⇒ และข้อความที่ขึ้น
    คือ "route ของมันไม่ได้มาร์ก x-not-mounted" **ซึ่งเป็นคำยืนยันเรื่องที่ด่านไม่ได้วัด**
    ⇒ ด่านที่พูดแทนสิ่งที่มองไม่เห็น แย่กว่าด่านที่บอกว่ามองไม่เห็น

    มาร์กเดินทางมากับข้อมูลที่มันอธิบาย ⇒ วัน mount จริง สัญญาเลิกมาร์ก สำเนาที่สร้าง
    ใหม่ก็ไม่มีมาร์ก ⇒ การยกเว้นหายไปเอง ไม่มีรายชื่อให้ใครลืมแก้
    """
    names: set[str] = set()
    found_mark = False
    for item in (vendor.get('paths') or {}).values():
        if not isinstance(item, dict):
            continue
        path_marked = bool(item.get('x-not-mounted'))
        for method, op in item.items():
            if method not in ('get', 'post', 'put', 'patch', 'delete'):
                continue
            if path_marked or (isinstance(op, dict) and op.get('x-not-mounted')):
                found_mark = True
                names |= refs_in(op)
    defs = (vendor.get('components') or {}).get('schemas') or {}
    seen: set[str] = set()
    queue = list(names)
    while queue:
        name = queue.pop()
        if name in seen:
            continue
        seen.add(name)
        queue.extend(refs_in(defs.get(name)) - seen)
    return seen, found_mark


def not_mounted_schemas() -> set[str]:
    """ชื่อ schema ที่ถูกอ้างจาก operation ซึ่งสัญญามาร์ก x-not-mounted ไว้

    อ่านจากสัญญาตรง ๆ ไม่ใช่รายชื่อที่พิมพ์ไว้ในสคริปต์นี้ ⇒ วันที่ route ถูก mount
    จริงและมาร์กถูกลบ ด่านนี้จะเลิกยกเว้นเองโดยไม่มีใครต้องมาแก้ที่นี่ ซึ่งตรงกับ
    ขั้นที่สัญญาเขียนไว้ว่าต้องทำอะไรพร้อมกันวัน mount

    🔴 อ่านผ่าน `git show main:<path>` เหมือน contract_signals ข้างบน ไม่ใช่อ่าน
    โฟลเดอร์ทำงาน — รอบแรกผมเขียน rglob บนต้นไม้ทำงาน ซึ่งเป็นรูปเดียวกับที่
    docstring ของฟังก์ชันนั้นเตือนไว้เอง: ป้ายว่า "สัญญาบน main" แต่วัดต้นไม้ของตัวเอง
    """
    if not CONTRACTS.is_dir():
        return set()
    import subprocess, yaml
    repo = CONTRACTS.parent
    listing = subprocess.run(['git', '-C', str(repo), 'ls-tree', '-r', '--name-only', 'main', 'contracts/'],
                             capture_output=True, text=True)
    if listing.returncode != 0:
        return set()
    names: set[str] = set()
    for rel in sorted(l for l in listing.stdout.splitlines() if l.endswith('/openapi.yaml')):
        blob = subprocess.run(['git', '-C', str(repo), 'show', f'main:{rel}'], capture_output=True, text=True)
        if blob.returncode != 0:
            continue
        try:
            doc = yaml.safe_load(blob.stdout) or {}
        except yaml.YAMLError:
            continue
        for item in (doc.get('paths') or {}).values():
            if not isinstance(item, dict):
                continue
            path_marked = bool(item.get('x-not-mounted'))
            for method, op in item.items():
                if method not in ('get', 'post', 'put', 'patch', 'delete'):
                    continue
                if path_marked or (isinstance(op, dict) and op.get('x-not-mounted')):
                    names |= refs_in(op)

    # ปิดวงให้ครบ: schema ที่ถูกอ้างจาก schema ที่ถูกอ้าง ก็ต้องนับด้วย
    #
    # 🔴 รอบแรกผมไล่แค่ชั้นเดียวจาก operation ⇒ ExportColumn ขึ้นแดงว่า "สำเนาเกินมา"
    # ทั้งที่มันถูกอ้างจาก ExportRequest ซึ่งเป็นของ route ที่ไม่ mount ⇒ ด่านจะชี้ว่า
    # ของถูกเป็นของผิด ซึ่งแย่กว่าปล่อยผ่าน เพราะคนจะไปแก้ของที่ไม่ได้พัง
    defs = {}
    for rel in sorted(l for l in listing.stdout.splitlines() if l.endswith('/openapi.yaml')):
        blob = subprocess.run(['git', '-C', str(repo), 'show', f'main:{rel}'], capture_output=True, text=True)
        if blob.returncode != 0:
            continue
        try:
            doc = yaml.safe_load(blob.stdout) or {}
        except yaml.YAMLError:
            continue
        for name, node in ((doc.get('components') or {}).get('schemas') or {}).items():
            defs.setdefault(name, node)

    seen = set()
    queue = list(names)
    while queue:
        name = queue.pop()
        if name in seen:
            continue
        seen.add(name)
        for ref in refs_in(defs.get(name)):
            if ref not in seen:
                queue.append(ref)
    return seen


def refs_in(node, depth: int = 0) -> set[str]:
    """ทุกชื่อ schema ที่ $ref ชี้ถึง ไล่ลงไปในทุกชั้น"""
    out: set[str] = set()
    if depth > 8:
        return out
    if isinstance(node, dict):
        ref = node.get('$ref')
        if isinstance(ref, str) and '/' in ref:
            out.add(ref.rsplit('/', 1)[1])
        for v in node.values():
            out |= refs_in(v, depth + 1)
    elif isinstance(node, list):
        for v in node:
            out |= refs_in(v, depth + 1)
    return out


# ───────── ใบคุมของด่านเอง ─────────
# 🔴 ทำไมต้องมีใบคุม: รอบ 6 ธ.ค. 2026 ผม probe shape() ตรง ๆ แล้วพบว่า TransRef เก่า vs ใหม่
# ได้ 'plain' เท่ากันทั้งสองขา ⇒ compare() คืน [] = "ไม่ต่าง" ทั้งที่สัญญาเปลี่ยน pattern ไปแล้ว
# ด่านที่ตอบ 0 เพราะมองไม่เห็น อ่านไม่ต่างจากด่านที่ตอบ 0 เพราะของตรงกัน ⇒ ต้องมีเคสที่ต้องแดง
# ค้างไว้ในไฟล์ ไม่ใช่ probe ที่รันครั้งเดียวแล้วหาย (pm h-mxc1z06oc92f3a)
TRANSREF_OLD = {'type': 'string', 'minLength': 1, 'maxLength': 64,
                'pattern': '^[A-Za-z0-9]+$'}
TRANSREF_NEW = {'type': 'string', 'minLength': 1, 'maxLength': 64,
                'pattern': '^[A-Za-z0-9][A-Za-z0-9-]{0,63}$'}


def self_test() -> int:
    """เคสที่ต้องแดง และเคสที่ต้องไม่แดง — สองขาเสมอ

    ศูนย์ที่ไม่มีใบคุมยิงคู่กัน ไม่ได้แปลว่าอะไร: เคส must-fire พิสูจน์ว่าด่านมองเห็น
    เคส must-not-fire พิสูจน์ว่ามันไม่ได้แดงไปทั่ว
    """
    fails = []

    def case(label, left, right, must_fire, strict):
        rows = compare(schema_signals(left, strict), schema_signals(right, strict),
                       'ซ้าย', 'ขวา')
        fired = bool(rows)
        ok = (fired == must_fire)
        leg = '(ก) strict' if strict else '(ข) loose'
        want = 'ต้องแดง' if must_fire else 'ต้องไม่แดง'
        print(f'  {"✅" if ok else "🔴"} {leg} · {want} · {label}'
              + (f' → {rows[0]}' if rows else ' → ไม่มีรายการ'))
        if not ok:
            fails.append(f'{leg} {label}')

    print('ใบคุมของ check-spec-freshness.py')
    for strict in (True, False):
        # เคสจริงที่ด่านเคยมองไม่เห็น: pattern ของ TransRef กว้างขึ้นใน 0.85.0
        case('TransRef pattern กว้างขึ้น (เก่า vs ใหม่)',
             {'TransRef': TRANSREF_OLD}, {'TransRef': TRANSREF_NEW}, True, strict)
        # ทิศทางกลับกันต้องแดงด้วย: สำเนาใหม่กว่าของสดก็คือของไม่ตรงกัน
        case('TransRef pattern แคบลง (ใหม่ vs เก่า)',
             {'TransRef': TRANSREF_NEW}, {'TransRef': TRANSREF_OLD}, True, strict)
        # pattern โผล่มาใหม่ทั้งอัน
        case('pattern เพิ่มเข้ามาจากที่ไม่มี',
             {'Code': {'type': 'string'}},
             {'Code': {'type': 'string', 'pattern': '^[a-z]+$'}}, True, strict)
        # ความสามารถเดิมของด่าน — ถ้าเคสนี้ไม่แดง แปลว่าตัวใบคุมเองพัง ไม่ใช่ shape() พัง
        case('enum เพิ่มสมาชิก (ความสามารถเดิม)',
             {'Channel': {'enum': ['API', 'WEB']}},
             {'Channel': {'enum': ['API', 'WEB', 'LINE']}}, True, strict)
        # pattern ที่เปลี่ยนข้างใน anyOf ต้องแดงด้วย ไม่ใช่แค่ตัว schema เอง
        case('pattern เปลี่ยนข้างใน anyOf',
             {'Ref': {'anyOf': [{'type': 'string', 'pattern': '^[A-Za-z0-9]+$'},
                                {'type': 'null'}]}},
             {'Ref': {'anyOf': [{'type': 'string', 'pattern': '^[A-Za-z0-9-]+$'},
                                {'type': 'null'}]}}, True, strict)
        # minLength / maxLength ก็เป็นขอบของชนิดเหมือน pattern (pm h-mxc294872fc404)
        case('maxLength เปลี่ยน',
             {'Ref': {'type': 'string', 'maxLength': 64}},
             {'Ref': {'type': 'string', 'maxLength': 128}}, True, strict)
        case('minLength เปลี่ยน',
             {'Ref': {'type': 'string', 'minLength': 1}},
             {'Ref': {'type': 'string', 'minLength': 2}}, True, strict)
        case('maxLength เพิ่มเข้ามาจากที่ไม่มี',
             {'Ref': {'type': 'string'}},
             {'Ref': {'type': 'string', 'maxLength': 64}}, True, strict)
        case('maxLength หายไป',
             {'Ref': {'type': 'string', 'maxLength': 64}},
             {'Ref': {'type': 'string'}}, True, strict)
        # pattern เท่ากันแต่ขอบยาวต่างกัน = ของต่างกัน ต้องไม่ถูกกลบด้วย pattern ที่เหมือน
        case('pattern เท่ากัน แต่ maxLength ต่าง',
             {'Ref': {'type': 'string', 'pattern': '^[a-z]+$', 'maxLength': 10}},
             {'Ref': {'type': 'string', 'pattern': '^[a-z]+$', 'maxLength': 20}}, True, strict)
        # must-not-fire: ขอบเท่ากันทั้งคู่
        case('minLength/maxLength เท่ากันทั้งคู่',
             {'Ref': {'type': 'string', 'minLength': 1, 'maxLength': 64}},
             {'Ref': {'type': 'string', 'minLength': 1, 'maxLength': 64}}, False, strict)
        # must-not-fire: pattern เดียวกันเป๊ะ
        case('pattern เหมือนกันเป๊ะ',
             {'TransRef': TRANSREF_NEW}, {'TransRef': dict(TRANSREF_NEW)}, False, strict)
        # must-not-fire: ไม่มี pattern ทั้งสองฝั่ง ⇒ ยังเป็น plain ตามเดิม
        case('ไม่มี pattern ทั้งสองฝั่ง',
             {'Code': {'type': 'string'}}, {'Code': {'type': 'string'}}, False, strict)
        print()

    if fails:
        print(f'🔴 ใบคุมไม่ผ่าน {len(fails)} เคส: ' + ' · '.join(fails))
        return 1
    print('✅ ใบคุมผ่านทุกเคส')
    return 0


def main() -> int:
    if not VENDOR.is_file():
        print(f'วัดไม่ได้: ไม่เจอสำเนา vendor ที่ {VENDOR}')
        return 2
    try:
        live = fetch_live()
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError) as e:
        print(f'วัดไม่ได้: ดึงเอกสารสดไม่ได้ — {e}')
        return 2
    vendor = json.loads(VENDOR.read_text())
    live_strict = schema_signals((live.get('components') or {}).get('schemas'), strict=True)
    vendor_strict = schema_signals((vendor.get('components') or {}).get('schemas'), strict=True)
    live_loose = schema_signals((live.get('components') or {}).get('schemas'), strict=False)

    # (ก) ของเสียจริง
    stale = compare(vendor_strict, live_strict, 'สำเนา', 'ของสด')
    missing = sorted(set(live_strict) - set(vendor_strict))
    print(f'(ก) สำเนา vendor เทียบเอกสารสด — schema สด {len(live_strict)} ใบ · สำเนา {len(vendor_strict)} ใบ')
    for row in stale:
        print(f'  🔴 {row}')
    for name in missing:
        print(f'  🔴 schema {name} มีในของสด แต่สำเนาไม่มี')

    # schema ที่สำเนามีแต่เอกสารสดไม่มี ไม่ใช่ของเสีย ถ้า route ของมันถูกมาร์ก
    # x-not-mounted ในสัญญา: เอกสารที่เสิร์ฟตัด operation ที่ยังไม่ mount ออก
    # แต่ SDK ยังต้องมีชนิดนั้น เพราะเมธอดยังอยู่พร้อมประโยค Not available yet
    # และถอดทิ้งวันนี้แล้วใส่คืนวัน mount คือ breaking สองรอบ (pm h-mx6p1kkda2fde8)
    #
    # พิมพ์ชื่อออกมา ไม่ปล่อยให้เงียบ: ตัวเลข 97 เทียบ 94 ที่ไม่มีคำอธิบาย
    # อ่านเหมือนของเสีย และคนที่มาอ่านทีหลังจะไล่หาว่าหายไปไหน
    extra = sorted(set(vendor_strict) - set(live_strict))
    undecidable = []
    if extra:
        # มาร์กในสำเนาก่อน เพราะ CI ไม่มีรีโปหลัก · แล้วเสริมด้วยสัญญาถ้าอ่านได้
        vendor_marks, vendor_has_marks = not_mounted_from_vendor(vendor)
        contract_marks = not_mounted_schemas()
        not_mounted = vendor_marks | contract_marks
        # แยก "ไม่ได้มาร์ก" ออกจาก "มองไม่เห็นมาร์ก" ให้ชัด
        could_look = vendor_has_marks or bool(CONTRACTS.is_dir())
        for name in extra:
            if name in not_mounted:
                print(f'  ⏸️  schema {name} มีในสำเนาแต่ไม่มีในเอกสารสด — '
                      f'route ของมันมาร์ก x-not-mounted ไว้ ถูกต้องแล้วที่สำเนายังมี')
            elif could_look:
                print(f'  🔴 schema {name} มีในสำเนาแต่ไม่มีในเอกสารสด '
                      f'และ route ของมันไม่ได้มาร์ก x-not-mounted — สำเนาเกินมา')
                # 🔴 บรรทัดนี้หายไปหนึ่งรอบตอนผมเขียนสถานะ ❓ เพิ่ม ⇒ ด่านพิมพ์แดง
                # แล้ว exit 0 ⇒ ใบคุม (schema ที่กุขึ้นมา) ขึ้นแดงถูกต้องแต่ CI เขียว
                # ⇒ ด่านที่แดงแล้วไม่ล้ม คือด่านที่ไม่มีอยู่ เจอเพราะรันใบคุมซ้ำ
                # หลังแก้ ไม่ใช่เพราะอ่านโค้ด
                stale.append(f'schema {name} เกินมาในสำเนา')
            else:
                undecidable.append(name)
                print(f'  ❓ schema {name} มีในสำเนาแต่ไม่มีในเอกสารสด '
                      f'— **ตัดสินไม่ได้**: สำเนานี้ไม่มีมาร์ก x-not-mounted เลย และ'
                      f'เครื่องนี้อ่านสัญญาไม่ได้ ⇒ สร้างสำเนาใหม่ด้วย '
                      f'scripts/build-vendored-spec.mjs ซึ่งคงมาร์กไว้ให้ CI อ่านได้')
                stale.append(f'schema {name} เกินมาในสำเนา')

    if not stale and not missing:
        # นับเฉพาะที่ยกเว้นจริง ไม่ใช่ len(extra) ทั้งก้อน: ถ้ามีตัวแดงอยู่ด้วย
        # ประโยคนี้จะอ่านเหมือนยกเว้นมันไปแล้ว ซึ่งเป็นคำโฆษณาของด่านเอง
        exempt = len(extra) - len(undecidable)
        print('  ✅ สำเนาตรงกับของที่ลูกค้าได้'
              + (f' (ไม่นับ {exempt} schema ของ route ที่ยังไม่ mount)' if exempt else ''))

    # (ข)+(ค) ยังไม่ deploy = คำเตือน ไม่ใช่สีแดง
    print()
    if not CONTRACTS.is_dir():
        if CONTRACTS_FROM_ENV:
            print(f'(ข) ข้าม: ตั้ง CONTRACTS_DIR ไว้ที่ {CONTRACTS} แต่ไม่เจอโฟลเดอร์นั้น')
        else:
            print('(ข) ข้าม: ไม่ได้ตั้ง CONTRACTS_DIR — ฝั่งนี้ต้องรันจากเครื่องที่มีรีโปหลัก (เทียบเอกสารสดกับสัญญาบน main)')
            print('     ฝั่ง (ก) ซึ่งเป็นด่านแดงตัวจริง ไม่ต้องใช้รีโปหลัก ⇒ ผลข้างบนใช้ได้ตามปกติ')
        return 1 if (stale or missing or undecidable) else 0
    main_sig, clashes = contracts_signals()
    coming = compare(live_loose, main_sig, 'ของสด', 'สัญญา main')
    print(f'(ข) เอกสารสดเทียบสัญญาบน main — {len(coming)} จุดที่สัญญาเดินหน้าไปก่อน (ยังไม่ deploy)')
    for row in coming:
        print(f'  ⚠️  {row}')
    if clashes:
        print(f'  (ชื่อ schema ที่ซ้ำข้ามไฟล์สัญญาและนิยามไม่เหมือนกัน ข้ามไว้: {", ".join(clashes)})')
    if coming:
        print('\n(ค) to-do ตอน deploy ลง: regenerate สำเนา แล้วไล่ยืนยันทุกบรรทัด ⚠️ ข้างบน')
    return 1 if (stale or missing or undecidable) else 0


if __name__ == '__main__':
    if '--self-test' in sys.argv:
        sys.exit(self_test())
    sys.exit(main())
