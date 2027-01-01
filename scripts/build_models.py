import bpy
import bmesh
import math
import os
import shutil

os.makedirs("assets/models", exist_ok=True)
os.makedirs("/tmp/pf_tex", exist_ok=True)

# Copy wood texture to /tmp for packing into GLB
wood_src = os.path.abspath("assets/textures/wood_desk.png")
wood_tmp = "/tmp/pf_tex/wood_desk.png"
if os.path.exists(wood_src):
    shutil.copy2(wood_src, wood_tmp)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'


def make_mat(name, color, roughness=0.6, metallic=0.0, emission=None, emission_strength=0.0, tex_path=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if tex_path and os.path.exists(tex_path):
        img = bpy.data.images.load(tex_path, check_existing=True)
        img.pack()
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = img
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_box(name, size, loc, mat, bevel=0.0, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=1.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)
    return obj


def add_cyl(name, radius, depth, loc, mat, segs=14, rot=(0, 0, 0), radius2=None):
    bm = bmesh.new()
    r2 = radius if radius2 is None else radius2
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=r2, depth=depth)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=1.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)
    return obj


def finalize_and_export(filepath):
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    if objs:
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Shift all objects so min Z = 0
    min_z = min(
        (o.matrix_world @ v.co).z
        for o in objs
        for v in o.data.vertices
    )
    for o in objs:
        o.location.z -= min_z

    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_lights=False,
        export_image_format='WEBP',
        export_image_quality=85,
        export_apply=True,
    )
    print(f"Exported {filepath}")


# 1. DETAILED WORKSTATION (Desk + Drawer Pedestal + Detailed Monitor + Detailed PC Tower + Keyboard/Mouse + Cables)
def build_workstation():
    reset_scene()
    m_wood = make_mat("DeskWood", (0.58, 0.42, 0.27), roughness=0.52, tex_path=wood_tmp)
    m_metal = make_mat("DarkMetal", (0.16, 0.18, 0.21), roughness=0.42, metallic=0.78)
    m_chrome = make_mat("ChromeTrim", (0.76, 0.80, 0.84), roughness=0.22, metallic=0.90)
    m_plastic = make_mat("MonitorPlastic", (0.11, 0.13, 0.16), roughness=0.42, metallic=0.12)
    m_rubber = make_mat("RubberDark", (0.06, 0.07, 0.09), roughness=0.88, metallic=0.02)
    m_screen = make_mat("ScreenMat", (0.06, 0.14, 0.22), roughness=0.14, metallic=0.12, emission=(0.12, 0.45, 0.65), emission_strength=0.45)
    m_case = make_mat("PCCase", (0.13, 0.15, 0.18), roughness=0.44, metallic=0.45)
    m_vent = make_mat("PCVent", (0.07, 0.08, 0.10), roughness=0.62, metallic=0.55)
    m_led_g = make_mat("LedGreen", (0.1, 0.92, 0.48), roughness=0.2, emission=(0.1, 0.92, 0.48), emission_strength=2.2)
    m_led_b = make_mat("LedBlue", (0.15, 0.68, 1.0), roughness=0.2, emission=(0.15, 0.68, 1.0), emission_strength=2.0)
    m_usb_b = make_mat("UsbBlue", (0.08, 0.36, 0.82), roughness=0.35, metallic=0.2)
    m_pad = make_mat("MousePad", (0.08, 0.11, 0.16), roughness=0.86)
    m_label = make_mat("AssetLabel", (0.90, 0.92, 0.94), roughness=0.4)

    # --- DESK ---
    add_box("TableTop", (1.52, 0.78, 0.042), (0, 0, 0.73), m_wood, bevel=0.008)
    # Cable grommet ring on back-right of tabletop
    add_cyl("CableGrommet", 0.036, 0.046, (0.34, 0.26, 0.732), m_rubber, segs=12)
    # Metal H-frame legs + crossbars + rubber leveling feet
    for sx in (-0.68, 0.68):
        add_box(f"LegF_{sx}", (0.045, 0.045, 0.70), (sx, -0.32, 0.36), m_metal, bevel=0.003)
        add_box(f"LegB_{sx}", (0.045, 0.045, 0.70), (sx, 0.32, 0.36), m_metal, bevel=0.003)
        add_box(f"LegBar_{sx}", (0.036, 0.64, 0.036), (sx, 0, 0.09), m_metal)
        add_box(f"LegTop_{sx}", (0.042, 0.66, 0.036), (sx, 0, 0.69), m_metal)
        for sy in (-0.32, 0.32):
            add_cyl(f"Foot_{sx}_{sy}", 0.024, 0.016, (sx, sy, 0.008), m_rubber, segs=10)
    add_box("BackBeam", (1.36, 0.032, 0.04), (0, 0.32, 0.69), m_metal)
    add_box("ModestyPanel", (1.32, 0.022, 0.34), (0, 0.31, 0.50), m_wood)

    # Under-desk cable management tray & corner L-brackets
    add_box("UnderCableTray", (0.92, 0.14, 0.08), (-0.08, 0.28, 0.63), m_metal, bevel=0.003)
    for sx in (-0.65, 0.65):
        add_box(f"CornerBracketF_{sx}", (0.06, 0.06, 0.018), (sx, -0.30, 0.705), m_chrome)
        add_box(f"CornerBracketB_{sx}", (0.06, 0.06, 0.018), (sx, 0.30, 0.705), m_chrome)

    # Under-desk 3-drawer pedestal on right side (kept clear of legs/chair)
    add_box("DrawerPedestal", (0.38, 0.48, 0.54), (0.46, 0.04, 0.43), m_wood, bevel=0.006)
    add_box("DrawerLock", (0.018, 0.012, 0.018), (0.60, -0.212, 0.63), m_chrome)
    for di, dz in enumerate((0.26, 0.43, 0.59)):
        add_box(f"DrawerFace_{di}", (0.35, 0.016, 0.145), (0.46, -0.205, dz), m_wood, bevel=0.003)
        add_box(f"DrawerHandle_{di}", (0.12, 0.018, 0.014), (0.46, -0.22, dz + 0.03), m_chrome, bevel=0.002)

    # --- MONITOR (Thin-bezel corporate display with stand, tilt hinge, buttons, rear ports & cables) ---
    add_box("MonBase", (0.25, 0.19, 0.014), (-0.05, 0.15, 0.758), m_metal, bevel=0.004)
    add_box("MonNeck", (0.052, 0.034, 0.21), (-0.05, 0.20, 0.86), m_metal, bevel=0.004)
    add_cyl("MonTiltHinge", 0.018, 0.065, (-0.05, 0.185, 0.985), m_chrome, segs=10, rot=(0, math.pi / 2, 0))
    add_box("MonVesaMount", (0.12, 0.026, 0.12), (-0.05, 0.175, 1.03), m_plastic, bevel=0.004)
    add_box("MonFrame", (0.58, 0.026, 0.35), (-0.05, 0.15, 1.03), m_plastic, bevel=0.005)
    # Bottom chin accent + power LED + OSD buttons
    add_box("MonChin", (0.58, 0.028, 0.022), (-0.05, 0.149, 0.866), m_metal, bevel=0.002)
    add_box("MonPowerLed", (0.014, 0.008, 0.006), (0.20, 0.135, 0.866), m_led_b)
    for bi in range(4):
        add_box(f"MonBtn_{bi}", (0.010, 0.006, 0.006), (0.12 + bi * 0.018, 0.145, 0.854), m_chrome)
    add_box("MonScreen", (0.54, 0.008, 0.31), (-0.05, 0.132, 1.03), m_screen)
    # Rear display ports & HDMI/Power cable stubs
    add_box("MonRearPorts", (0.16, 0.014, 0.032), (-0.05, 0.166, 0.92), m_vent)
    add_cyl("MonHdmiCable", 0.006, 0.18, (-0.08, 0.20, 0.83), m_rubber, segs=8, rot=(0.22, 0, 0))
    add_cyl("MonPwrCable", 0.006, 0.18, (-0.02, 0.20, 0.83), m_rubber, segs=8, rot=(0.22, 0, 0))

    # --- PC TOWER (Mid-tower chassis with front mesh, optical bay, USB/audio, LED, side vent & screws, rear PSU/I/O & cables) ---
    cx, cy = 0.54, 0.05
    add_box("PCTower", (0.21, 0.45, 0.44), (cx, cy, 0.975), m_case, bevel=0.008)
    # Top magnetic dust filter vent
    add_box("PCTopVent", (0.14, 0.24, 0.008), (cx, cy + 0.02, 1.198), m_vent, bevel=0.002)
    # Rubber feet under PC case
    for fx in (-0.075, 0.075):
        for fy in (-0.17, 0.17):
            add_cyl(f"PCFoot_{fx}_{fy}", 0.016, 0.012, (cx + fx, cy + fy, 0.757), m_rubber, segs=8)
    # Front bezel & perforated intake grille with horizontal louver slats
    add_box("PCFrontBezel", (0.205, 0.022, 0.43), (cx, cy - 0.226, 0.975), m_plastic, bevel=0.005)
    add_box("PCFrontVent", (0.155, 0.010, 0.24), (cx, cy - 0.236, 0.91), m_vent)
    for vi in range(5):
        add_box(f"PCFrontSlat_{vi}", (0.15, 0.012, 0.008), (cx, cy - 0.238, 0.82 + vi * 0.045), m_metal)
    # Front I/O strip: Power button + ring LED + 2x USB 3.0 blue ports + audio jacks
    add_cyl("PCPwrBtn", 0.012, 0.010, (cx - 0.06, cy - 0.238, 1.135), m_chrome, segs=12, rot=(math.pi / 2, 0, 0))
    add_box("PCPowerLed", (0.026, 0.008, 0.008), (cx - 0.06, cy - 0.240, 1.112), m_led_g)
    add_box("PCUsb1", (0.016, 0.008, 0.009), (cx + 0.01, cy - 0.238, 1.135), m_usb_b)
    add_box("PCUsb2", (0.016, 0.008, 0.009), (cx + 0.035, cy - 0.238, 1.135), m_usb_b)
    add_cyl("PCAudio1", 0.004, 0.008, (cx + 0.062, cy - 0.238, 1.135), m_led_g, segs=8, rot=(math.pi / 2, 0, 0))
    add_cyl("PCAudio2", 0.004, 0.008, (cx + 0.075, cy - 0.238, 1.135), m_metal, segs=8, rot=(math.pi / 2, 0, 0))
    # Asset tag sticker on front-top
    add_box("PCAssetTag", (0.055, 0.004, 0.022), (cx + 0.03, cy - 0.238, 1.075), m_label)
    # Side panel intake vent + recessed grip + 4 thumb screws (on inner -X face visible from desk)
    add_box("PCSideVent", (0.008, 0.16, 0.16), (cx - 0.106, cy - 0.02, 0.96), m_vent)
    for sy in (-0.18, 0.18):
        for sz in (0.79, 1.16):
            add_cyl(f"PCScrew_{sy}_{sz}", 0.006, 0.010, (cx - 0.106, cy + sy, sz), m_chrome, segs=8, rot=(0, math.pi / 2, 0))
    # Rear PSU grill, I/O shield, exhaust fan grille, and routed power + LAN cables (+Y face)
    add_box("PCRearPSU", (0.15, 0.012, 0.09), (cx, cy + 0.226, 0.82), m_vent)
    add_box("PCRearIO", (0.05, 0.010, 0.15), (cx - 0.05, cy + 0.226, 1.02), m_chrome)
    add_cyl("PCRearFan", 0.048, 0.010, (cx + 0.035, cy + 0.226, 1.06), m_vent, segs=12, rot=(math.pi / 2, 0, 0))
    add_cyl("PCRearPwrCord", 0.007, 0.22, (cx - 0.03, cy + 0.26, 0.77), m_rubber, segs=8, rot=(0.45, 0, 0.3))
    add_cyl("PCRearLanCord", 0.005, 0.24, (cx - 0.06, cy + 0.25, 0.88), m_usb_b, segs=6, rot=(0.35, 0, 0.45))

    # --- KEYBOARD & MOUSE ---
    add_box("KeyboardBase", (0.43, 0.15, 0.016), (-0.08, -0.10, 0.760), m_plastic, bevel=0.004)
    add_box("Keyboard", (0.40, 0.125, 0.012), (-0.08, -0.095, 0.771), m_plastic, bevel=0.002)
    add_box("KbLed", (0.028, 0.006, 0.004), (0.10, -0.04, 0.776), m_led_g)
    add_box("MousePad", (0.25, 0.21, 0.004), (0.25, -0.11, 0.753), m_pad, bevel=0.001)
    add_box("Mouse", (0.064, 0.112, 0.028), (0.25, -0.11, 0.769), m_plastic, bevel=0.012)
    add_cyl("MouseWheel", 0.008, 0.008, (0.25, -0.078, 0.781), m_chrome, segs=10, rot=(0, math.pi / 2, 0))

    finalize_and_export("assets/models/workstation.glb")


# 2. DETAILED ERGONOMIC OFFICE CHAIR
def build_office_chair():
    reset_scene()
    m_fabric = make_mat("ChairFabric", (0.14, 0.19, 0.25), roughness=0.84)
    m_mesh = make_mat("ChairMesh", (0.10, 0.13, 0.18), roughness=0.72)
    m_chrome = make_mat("ChairMetal", (0.68, 0.72, 0.78), roughness=0.24, metallic=0.88)
    m_plastic = make_mat("ChairPlastic", (0.09, 0.10, 0.12), roughness=0.48)
    m_rubber = make_mat("ChairRubber", (0.05, 0.05, 0.06), roughness=0.86)

    # 5-star wheel base with dual-wheel casters
    add_cyl("CenterHub", 0.048, 0.075, (0, 0, 0.085), m_chrome, segs=12)
    for i in range(5):
        ang = i * (2 * math.pi / 5)
        lx = math.cos(ang) * 0.155
        ly = math.sin(ang) * 0.155
        add_box(f"StarLeg_{i}", (0.30, 0.036, 0.028), (lx, ly, 0.078), m_chrome, bevel=0.004, rot=(0, 0, ang))
        cx = math.cos(ang) * 0.29
        cy = math.sin(ang) * 0.29
        add_cyl(f"CasterHood_{i}", 0.020, 0.036, (cx, cy, 0.052), m_plastic, segs=8)
        add_cyl(f"Wheel_{i}", 0.027, 0.036, (cx, cy, 0.027), m_rubber, segs=10, rot=(math.pi / 2, 0, ang))

    # Telescopic pneumatic cylinder + tilt mechanism + adjustment lever
    add_cyl("LiftSleeve", 0.032, 0.20, (0, 0, 0.19), m_plastic, segs=12)
    add_cyl("LiftPost", 0.022, 0.22, (0, 0, 0.34), m_chrome, segs=12)
    add_box("TiltMechanism", (0.18, 0.20, 0.055), (0, 0.02, 0.42), m_plastic, bevel=0.006)
    add_cyl("HeightLever", 0.007, 0.14, (0.14, 0.0, 0.41), m_chrome, segs=8, rot=(0, math.pi / 2, 0))
    add_box("LeverPaddle", (0.045, 0.028, 0.012), (0.21, 0.0, 0.41), m_plastic, bevel=0.003)

    # Seat cushion with contoured underside shell + waterfall front edge
    add_box("SeatShell", (0.46, 0.44, 0.025), (0, 0, 0.445), m_plastic, bevel=0.008)
    add_box("Seat", (0.48, 0.46, 0.072), (0, 0, 0.485), m_fabric, bevel=0.022)

    # Ergonomic Backrest frame + contoured lumbar cushion + mesh panel + headrest
    add_box("BackSpine", (0.075, 0.042, 0.46), (0, 0.235, 0.69), m_plastic, bevel=0.008)
    add_box("BackFrameL", (0.032, 0.038, 0.50), (-0.215, 0.215, 0.79), m_plastic, bevel=0.006)
    add_box("BackFrameR", (0.032, 0.038, 0.50), (0.215, 0.215, 0.79), m_plastic, bevel=0.006)
    add_box("BackFrameTop", (0.46, 0.040, 0.035), (0, 0.215, 1.04), m_plastic, bevel=0.008)
    add_box("LumbarBar", (0.42, 0.028, 0.055), (0, 0.228, 0.69), m_chrome, bevel=0.005)
    add_box("LumbarPad", (0.32, 0.032, 0.10), (0, 0.194, 0.68), m_fabric, bevel=0.012)
    add_box("Backrest", (0.41, 0.032, 0.47), (0, 0.21, 0.79), m_mesh, bevel=0.012)
    # Ergonomic headrest stem & curved cushion
    add_box("HeadrestStem", (0.055, 0.024, 0.09), (0, 0.222, 1.08), m_plastic, bevel=0.004)
    add_box("HeadrestPad", (0.26, 0.048, 0.115), (0, 0.195, 1.14), m_fabric, bevel=0.018, rot=(-0.12, 0, 0))

    # T-shaped Armrests with soft rubber pads
    for sx in (-0.255, 0.255):
        add_box(f"ArmBracket_{sx}", (0.09, 0.038, 0.028), (sx * 0.85, 0.02, 0.45), m_plastic)
        add_box(f"ArmPost_{sx}", (0.032, 0.042, 0.22), (sx, 0.02, 0.57), m_plastic, bevel=0.004)
        add_box(f"ArmPad_{sx}", (0.062, 0.27, 0.028), (sx, 0.0, 0.685), m_rubber, bevel=0.009)

    finalize_and_export("assets/models/office_chair.glb")


# 3. DETAILED SHARED MULTIFUNCTION PRINTER (MFP-01)
def build_printer():
    reset_scene()
    m_body = make_mat("PrinterWhite", (0.86, 0.88, 0.90), roughness=0.42)
    m_dark = make_mat("PrinterDark", (0.14, 0.16, 0.20), roughness=0.48)
    m_tray = make_mat("PrinterTray", (0.72, 0.75, 0.79), roughness=0.48)
    m_chrome = make_mat("PrinterMetal", (0.65, 0.69, 0.74), roughness=0.28, metallic=0.82)
    m_lcd = make_mat("PrinterLCD", (0.08, 0.42, 0.56), roughness=0.18, emission=(0.12, 0.68, 0.84), emission_strength=0.95)
    m_led = make_mat("PrinterLed", (0.95, 0.55, 0.1), roughness=0.2, emission=(0.95, 0.55, 0.1), emission_strength=1.8)
    m_led_g = make_mat("PrinterLedG", (0.15, 0.92, 0.45), roughness=0.2, emission=(0.15, 0.92, 0.45), emission_strength=1.8)
    m_paper = make_mat("PaperWhite", (0.96, 0.97, 0.98), roughness=0.78)

    # Caster feet
    for fx in (-0.28, 0.28):
        for fy in (-0.26, 0.26):
            add_cyl(f"PrtWheel_{fx}_{fy}", 0.025, 0.032, (fx, fy, 0.025), m_dark, segs=10)

    # Base pedestal with 2 paper trays, recessed pull handles & paper level gauge
    add_box("BaseBody", (0.68, 0.64, 0.59), (0, 0, 0.34), m_body, bevel=0.014)
    for ti, tz in enumerate((0.18, 0.34)):
        add_box(f"Tray_{ti}", (0.55, 0.035, 0.135), (0, -0.32, tz), m_tray, bevel=0.006)
        add_box(f"TrayHandle_{ti}", (0.16, 0.022, 0.024), (0, -0.338, tz + 0.035), m_dark, bevel=0.003)
        add_box(f"TrayGauge_{ti}", (0.018, 0.012, 0.065), (-0.22, -0.336, tz), m_lcd)

    # Front Toner / Cartridge Access Hatch with grip latch
    add_box("TonerHatch", (0.56, 0.025, 0.16), (0, -0.32, 0.52), m_body, bevel=0.006)
    add_box("TonerLatch", (0.10, 0.020, 0.022), (0.20, -0.334, 0.55), m_dark, bevel=0.003)

    # Output cavity with paper catcher tray, feed roller & printed sheet
    add_box("OutputCavity", (0.52, 0.44, 0.17), (-0.04, -0.07, 0.72), m_dark)
    add_cyl("FeedRoller", 0.016, 0.42, (-0.04, 0.08, 0.74), m_chrome, segs=10, rot=(0, math.pi / 2, 0))
    add_box("PrintedPaper", (0.24, 0.28, 0.008), (-0.04, -0.10, 0.642), m_paper)
    add_box("RightPillar", (0.14, 0.62, 0.19), (0.27, 0, 0.73), m_body, bevel=0.008)
    add_box("BackPillar", (0.68, 0.18, 0.19), (0, 0.23, 0.73), m_body, bevel=0.008)

    # Side ventilation louvers on left/right panels
    for si in range(4):
        add_box(f"SideVentL_{si}", (0.012, 0.28, 0.014), (-0.342, 0.04, 0.36 + si * 0.045), m_dark)
        add_box(f"SideVentR_{si}", (0.012, 0.28, 0.014), (0.342, 0.04, 0.36 + si * 0.045), m_dark)

    # Scanner top unit + ADF automatic document feeder with paper guides
    add_box("ScannerTop", (0.70, 0.66, 0.11), (0, 0, 0.875), m_body, bevel=0.012)
    add_box("ADFTop", (0.56, 0.42, 0.08), (-0.03, 0.04, 0.97), m_dark, bevel=0.012)
    add_box("ADFInputTray", (0.32, 0.26, 0.015), (-0.08, 0.04, 1.02), m_tray, bevel=0.004, rot=(0, 0.14, 0))
    add_box("ADFPaperStack", (0.24, 0.20, 0.012), (-0.08, 0.04, 1.032), m_paper, rot=(0, 0.14, 0))

    # Tilted Control Panel with backlit LCD, tactile keypad buttons & dual status LEDs
    add_box("ControlPanel", (0.32, 0.13, 0.048), (0.18, -0.34, 0.90), m_dark, bevel=0.006, rot=(0.45, 0, 0))
    add_box("ControlLCD", (0.15, 0.075, 0.012), (0.12, -0.352, 0.922), m_lcd, rot=(0.45, 0, 0))
    for kb in range(3):
        add_box(f"CtrlBtn_{kb}", (0.022, 0.018, 0.012), (0.23 + kb * 0.030, -0.348, 0.920), m_body, rot=(0.45, 0, 0))
    add_box("StatusLedErr", (0.020, 0.020, 0.012), (0.30, -0.365, 0.935), m_led, rot=(0.45, 0, 0))
    add_box("StatusLedOk", (0.020, 0.020, 0.012), (0.27, -0.365, 0.935), m_led_g, rot=(0.45, 0, 0))

    finalize_and_export("assets/models/printer_mfp.glb")


# 4. DETAILED ENTERPRISE SERVER RACK (Patch Panel + Core Switch + Rack Servers + UPS + Patch Cables)
def build_server_rack():
    reset_scene()
    m_rack = make_mat("RackSteel", (0.10, 0.11, 0.13), roughness=0.42, metallic=0.82)
    m_blade = make_mat("ServerBlade", (0.17, 0.19, 0.22), roughness=0.38, metallic=0.65)
    m_switch = make_mat("SwitchChassis", (0.13, 0.17, 0.24), roughness=0.36, metallic=0.72)
    m_ups = make_mat("UpsChassis", (0.08, 0.09, 0.11), roughness=0.48, metallic=0.60)
    m_chrome = make_mat("RackRail", (0.68, 0.72, 0.76), roughness=0.25, metallic=0.88)
    m_led_b = make_mat("LedBlue", (0.15, 0.65, 1.0), roughness=0.2, emission=(0.15, 0.65, 1.0), emission_strength=2.2)
    m_led_g = make_mat("LedGreen", (0.15, 0.95, 0.45), roughness=0.2, emission=(0.15, 0.95, 0.45), emission_strength=2.0)
    m_led_a = make_mat("LedAmber", (1.0, 0.65, 0.1), roughness=0.2, emission=(1.0, 0.65, 0.1), emission_strength=2.0)
    m_cable_b = make_mat("PatchBlue", (0.10, 0.40, 0.85), roughness=0.50)
    m_cable_y = make_mat("PatchYellow", (0.90, 0.72, 0.10), roughness=0.50)

    # Outer cabinet frame (0.80m W x 0.90m D x 2.05m H) + Top Exhaust Fan Hood + Side Vents + Rear PDU
    add_box("RackBody", (0.80, 0.88, 2.04), (0, 0, 1.02), m_rack, bevel=0.012)
    add_box("TopFanHood", (0.68, 0.72, 0.05), (0, 0, 2.065), m_blade, bevel=0.006)
    for sx in (-0.402, 0.402):
        for vi in range(4):
            add_box(f"SideVent_{sx}_{vi}", (0.008, 0.54, 0.032), (sx, 0, 0.42 + vi * 0.42), m_ups)
    # Rear vertical PDU power distribution strip
    add_box("RearPDU", (0.055, 0.045, 1.62), (0.31, 0.448, 1.02), m_ups, bevel=0.004)
    add_box("RearPDULed", (0.016, 0.010, 0.016), (0.31, 0.472, 1.72), m_led_g)
    # Front vertical mounting rails with rack ears
    for rx in (-0.36, 0.36):
        add_box(f"MountRail_{rx}", (0.032, 0.024, 1.92), (rx, -0.445, 1.02), m_chrome)

    # Bottom 2U Rackmount UPS Unit (z = 0.22)
    add_box("UpsUnit", (0.68, 0.05, 0.22), (0, -0.448, 0.24), m_ups, bevel=0.004)
    add_box("UpsLcd", (0.14, 0.012, 0.065), (-0.18, -0.474, 0.25), m_led_b)
    add_box("UpsBatBar", (0.16, 0.012, 0.022), (0.06, -0.474, 0.26), m_led_g)
    add_box("UpsVent", (0.18, 0.012, 0.14), (0.24, -0.474, 0.24), m_rack)

    # 4x 2U Enterprise Blade/Storage Servers (z = 0.50 .. 1.25) with Drive Caddies & LEDs
    for i in range(4):
        z = 0.50 + i * 0.22
        add_box(f"Blade_{i}", (0.68, 0.045, 0.17), (0, -0.448, z), m_blade, bevel=0.004)
        # 4 Hot-swap drive bay caddies across front
        for di in range(4):
            dx = -0.22 + di * 0.115
            add_box(f"DriveBay_{i}_{di}", (0.095, 0.016, 0.065), (dx, -0.472, z), m_rack, bevel=0.002)
            add_box(f"DriveLed_{i}_{di}", (0.012, 0.010, 0.012), (dx - 0.032, -0.480, z + 0.018), m_led_g if (i + di) % 3 != 0 else m_led_b)
        # Rack pull handles on left & right
        for hx in (-0.32, 0.32):
            add_box(f"BladeHandle_{i}_{hx}", (0.016, 0.028, 0.10), (hx, -0.476, z), m_chrome)

    # 2x 1U Managed Core Network Switches (z = 1.42, 1.58) with RJ45 Port Banks & SFP Uplinks
    for si, sz in enumerate((1.42, 1.58)):
        add_box(f"CoreSwitch_{si}", (0.68, 0.045, 0.11), (0, -0.448, sz), m_switch, bevel=0.003)
        # 2x 12-port RJ45 blocks
        for pb in (-0.16, 0.08):
            add_box(f"PortBank_{si}_{pb}", (0.20, 0.016, 0.048), (pb, -0.472, sz - 0.008), m_rack)
            add_box(f"PortLeds_{si}_{pb}", (0.19, 0.010, 0.012), (pb, -0.478, sz + 0.024), m_led_g if si == 0 else m_led_a)
        # SFP fiber uplinks on right
        add_box(f"SfpBank_{si}", (0.08, 0.016, 0.048), (0.26, -0.472, sz), m_chrome)

    # 1U 24-Port Patch Panel (z = 1.76) + Cable Management Brush Bar (z = 1.88)
    add_box("PatchPanel", (0.68, 0.042, 0.10), (0, -0.448, 1.76), m_rack, bevel=0.003)
    for pi in range(6):
        px = -0.25 + pi * 0.10
        add_box(f"PatchBlock_{pi}", (0.075, 0.016, 0.036), (px, -0.470, 1.76), m_blade)
        # Patch cord jumping from patch panel down to core switch
        mat_c = m_cable_b if pi % 2 == 0 else m_cable_y
        add_cyl(f"PatchCord_{pi}", 0.007, 0.24, (px, -0.486, 1.64), mat_c, segs=6)
    add_box("CableManager", (0.68, 0.048, 0.065), (0, -0.452, 1.88), m_ups, bevel=0.003)

    finalize_and_export("assets/models/server_rack.glb")


# 5. DETAILED SPLIT AC INDOOR UNIT
def build_ac_unit():
    reset_scene()
    m_white = make_mat("ACWhite", (0.91, 0.92, 0.94), roughness=0.34)
    m_dark = make_mat("ACVent", (0.14, 0.16, 0.19), roughness=0.58)
    m_trim = make_mat("ACTrim", (0.72, 0.76, 0.80), roughness=0.28, metallic=0.65)
    m_led = make_mat("ACDisplay", (0.15, 0.88, 0.98), roughness=0.2, emission=(0.15, 0.88, 0.98), emission_strength=1.9)
    m_led_g = make_mat("ACPwrLed", (0.15, 0.92, 0.45), roughness=0.2, emission=(0.15, 0.92, 0.45), emission_strength=1.6)

    add_box("ACMain", (1.06, 0.24, 0.30), (0, 0, 0.15), m_white, bevel=0.024)
    # Front removable filter panel seam + silver accent strip
    add_box("ACFrontStrip", (1.02, 0.012, 0.018), (0, -0.122, 0.13), m_trim)
    # Top intake grille slats
    for gi in range(4):
        add_box(f"ACTopGrille_{gi}", (0.90, 0.014, 0.010), (0, -0.05 + gi * 0.035, 0.302), m_dark)
    # Lower discharge cavity + dual louver vanes
    add_box("ACDischarge", (0.94, 0.032, 0.068), (0, -0.112, 0.055), m_dark)
    add_box("ACLouver", (0.92, 0.042, 0.014), (0, -0.126, 0.048), m_white, rot=(0.35, 0, 0))
    # Digital temperature display window + status LEDs
    add_box("ACDisplayWin", (0.15, 0.010, 0.055), (0.28, -0.122, 0.19), m_dark, bevel=0.002)
    add_box("ACDigits", (0.075, 0.008, 0.026), (0.27, -0.126, 0.19), m_led)
    add_box("ACPwrDot", (0.012, 0.008, 0.012), (0.33, -0.126, 0.19), m_led_g)

    finalize_and_export("assets/models/ac_unit.glb")


# 6. INDONESIAN OFFICE NPC CHARACTER (Preserved)
def build_npc():
    reset_scene()
    m_skin = make_mat("SkinMat", (0.78, 0.58, 0.44), roughness=0.68)
    m_shirt = make_mat("ShirtMat", (0.20, 0.44, 0.68), roughness=0.72)
    m_pants = make_mat("PantsMat", (0.16, 0.18, 0.22), roughness=0.78)
    m_shoes = make_mat("ShoesMat", (0.08, 0.08, 0.09), roughness=0.45)
    m_hair = make_mat("HairMat", (0.08, 0.07, 0.07), roughness=0.65)
    m_lanyard = make_mat("LanyardMat", (0.06, 0.68, 0.60), roughness=0.5)
    m_badge = make_mat("BadgeMat", (0.94, 0.95, 0.96), roughness=0.3)

    for sx in (-0.10, 0.10):
        add_box(f"Shoe_{sx}", (0.10, 0.22, 0.08), (sx, -0.03, 0.04), m_shoes, bevel=0.015)
        add_box(f"Leg_{sx}", (0.12, 0.13, 0.74), (sx, 0, 0.45), m_pants, bevel=0.02)

    add_box("Torso", (0.40, 0.23, 0.54), (0, 0, 1.07), m_shirt, bevel=0.035)
    add_box("LanyardStrap", (0.14, 0.02, 0.20), (0, -0.118, 1.19), m_lanyard)
    add_box("IDBadge", (0.07, 0.015, 0.10), (0, -0.125, 1.05), m_badge, bevel=0.004)

    for sx in (-0.27, 0.27):
        add_box(f"Arm_{sx}", (0.10, 0.11, 0.48), (sx, 0, 1.06), m_shirt, bevel=0.025)
        add_box(f"Hand_{sx}", (0.08, 0.09, 0.10), (sx, 0, 0.79), m_skin, bevel=0.02)

    add_cyl("Neck", 0.055, 0.09, (0, 0, 1.37), m_skin, segs=10)
    add_box("Head", (0.21, 0.22, 0.24), (0, 0, 1.52), m_skin, bevel=0.045)
    add_box("HairTop", (0.225, 0.235, 0.11), (0, 0.01, 1.61), m_hair, bevel=0.035)
    add_box("HairBack", (0.22, 0.08, 0.16), (0, 0.09, 1.53), m_hair, bevel=0.02)
    for sx in (-0.045, 0.045):
        add_box(f"Eye_{sx}", (0.022, 0.012, 0.022), (sx, -0.108, 1.53), m_hair)

    finalize_and_export("assets/models/npc_character.glb")


if __name__ == "__main__":
    build_workstation()
    build_office_chair()
    build_printer()
    build_server_rack()
    build_ac_unit()
    build_npc()
    print("All models built successfully.")
