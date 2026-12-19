from collections import defaultdict
import json
from pathlib import Path
import math
import sys

import bpy
from mathutils import Vector

OUT = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
MM = .001


def meters(values):
    return tuple(value * MM for value in values)


def material(name, color, metallic=.0, roughness=.45):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return mat


def bevel(obj, width, segments=3):
    modifier = obj.modifiers.new("Edge radius", "BEVEL")
    modifier.width = width * MM
    modifier.segments = segments
    normal = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    normal.keep_sharp = True


def box(name, pos, dimensions, mat, radius=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=meters(pos))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = meters(dimensions)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if radius:
        bevel(obj, radius)
    return obj


def cylinder(name, pos, radius, depth, mat, rotation=(0, 0, 0), vertices=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius * MM, depth=depth * MM,
                                       location=meters(pos), rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = len(polygon.vertices) == 4
    return obj


def tube(name, points, radius, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius * MM
    curve.bevel_resolution = 2
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, position in zip(spline.bezier_points, points):
        point.co = meters(position)
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)


def exos(sas, ironwolf=False):
    # Exos X24 SATA/SAS physical envelopes, Seagate DS2080 and 206449100.
    # Housing and connector details are modeled approximations within that envelope.
    body = material("Die-cast aluminium", (.095, .108, .122), .72, .37)
    cover = material("Stamped steel", (.62, .65, .68), .83, .31)
    fastener = material("Steel fasteners", (.29, .32, .35), .77, .35)
    dark = material("Connector plastic", (.023, .027, .031), .0, .51)
    gold = material("Contacts", (.63, .37, .08), .81, .26)
    board = material("Green solder mask", (.027, .14, .086), .16, .43)
    paper = material("Matte label", (.75, .77, .75), .0, .73)
    ink = material("Label ink", (.017, .025, .02), .0, .66)
    accent = material("IronWolf red" if ironwolf else "Enterprise green", (.49, .03, .028) if ironwolf else (.022, .29, .12), .05, .58)
    box("Base casting", (0, .75, .55), (101.85, 145.5, 23), body, 1.15)
    box("Top cover", (0, 0, 12.255), (99.25, 147, 1.24), cover, .52)
    box("Bottom cover", (0, 0, -12.285), (97.9, 146.2, 1.53), fastener, .38)
    box("Gasket", (0, 0, 11.55), (100, 145.8, .38), dark, .17)
    box("Label stock", (-.6, 6, 12.91), (81, 97, .28), paper, .10)
    box("Product color band", (-.6, 37, 13.052), (81, 22 if ironwolf else 14, .01), accent)
    for index in range(32):
        width = .30 if index % 4 else .61
        box("Barcode", (-35 + index * 1.2, -27, 13.052), (width, 8, .01), ink)
    for index, length in enumerate((48, 34, 41, 28, 37)):
        box("Data rule", (-36 + length / 2, 20 - 6 * index, 13.052), (length, .58, .01), ink)
    for x in (-43.4, 43.4):
        for y in (-64, 15, 64):
            cylinder("Cover screw", (x, y, 12.88), 2.15, .29, fastener)
            cylinder("Torx recess", (x, y, 13.035), 1.0, .01, dark, vertices=6)
    for x in (-50.60, 50.60):
        for y in (-49.5, 26.7):
            cylinder("Side mounting recess", (x, y, -6.7), 2.12, .48, dark, (0, math.pi / 2, 0))
            cylinder("Thread collar", (x * .999, y, -6.7), 1.7, .52, fastener, (0, math.pi / 2, 0))
    box("Controller PCB", (0, -51, -12.3), (87, 35, .9), board, .24)
    box("Controller", (9, -49, -12.86), (13, 13, .38), dark, .09)
    box("Cache IC", (-13, -47, -12.85), (12, 8, .36), dark, .07)
    for index in range(18):
        x = -37 + (index % 9) * 3.3
        y = -42 + (index // 9) * 3.5
        box("Board component", (x, y, -12.84), (1.3, .92, .33), fastener)
    if sas:
        box("SAS connector bridge", (17, -70, -7.3), (43, 7, 5), dark, .42)
    segments = ((4.8, 7, 1.12), (21.5, 15, .94))
    if sas:
        segments += ((33.8, 7, .72),)
    for start, count, pitch in segments:
        box("Connector tongue", (start + (count - 1) * pitch / 2, -69.6, -6.85),
            (count * pitch + 2.1, 7.8, 2.6), dark, .32)
        for pin in range(count):
            box("Gold finger", (start + pin * pitch, -70, -5.53), (.6 * pitch, 4.7, .07), gold)


def cooler():
    # Original NH-D15, EAN 4716123315360 with stock fans, Noctua infosheet.
    alu = material("Nickel plated aluminium", (.64, .65, .67), .85, .32)
    pipe = material("Nickel plated copper", (.52, .55, .57), .78, .27)
    cream = material("Fan frame", (.61, .46, .28), .0, .54)
    brown = material("Fan blades", (.20, .068, .04), .0, .5)
    stamp = material("Fasteners", (.24, .26, .27), .55, .4)
    for tower in (-53, 28):
        for layer in range(45):
            z = -36 + layer * 2.48
            depth = 46 if layer >= 8 else 36
            box("Aluminium cooling fin", (0, tower, z), (150, depth, .44), alu, .21)
    box("Contact plate", (0, -10, -80.15), (38, 40, 4.7), pipe, .9)
    box("Mounting bridge", (0, -10, -72.6), (83, 16, 3.5), stamp, .6)
    for x in (-42, 42):
        cylinder("Mounting screw", (x, -10, -68.5), 3.7, 5.2, pipe)
    for row in (-31, -19, -7, 7, 19, 31):
        tube("6 mm heatpipe", [(row,-53,77),(row,-53,-52),(row,-43,-67),(row*.46,-10,-75),
                            (row,13,-66),(row,28,-52),(row,28,77)], 3, pipe)
    axis = (math.pi / 2, 0, 0)
    for y in (-12.5, 68):
        for side in (-1, 1):
            box("Fan frame side", (side*71,y,12), (8,25,117), cream, 3)
            box("Fan corner", (side*61,y,(-1 if side < 0 else 1)*55+12), (16,25,15), cream, 3)
        for i in range(36):
            a = i * math.tau / 36
            obj = box("Rounded fan frame", (math.sin(a)*67,y,math.cos(a)*67+12),
                      (5.4,25,14), cream, 1.4)
            obj.rotation_euler.y = a + math.pi / 2
        cylinder("Fan hub", (0,y,12), 21, 21, brown, axis)
        for i in range(7):
            a = i * math.tau / 7
            obj = box("Fan blade", (math.sin(a)*42,y+1,math.cos(a)*42+12), (18,3.8,35), brown, 1.7)
            obj.rotation_euler.y = a + .46


def north():
    # Fractal North Charcoal Black Mesh. Drawing-derived envelope; modeled finish.
    shell = material("Powder-coated steel", (.036,.047,.061), .44,.46)
    mesh = material("Perforated steel", (.008,.013,.018), .41,.63)
    edge = material("Rolled edge", (.076,.092,.106), .42,.37)
    feet = material("Rubber", (.014,.019,.023), .0,.75)
    woods = [material("Walnut "+str(i), color, .0,.42) for i,color in enumerate(
        ((.23,.105,.04),(.16,.073,.028),(.29,.14,.059),(.20,.088,.034),(.25,.113,.048)))]
    brass = material("Brass button", (.37,.23,.09), .75,.27)
    box("Steel chassis", (0,5,4), (214,425,443), shell, 4)
    box("Mesh backing", (0,-211,5), (202,22,423), mesh, 3)
    for i in range(13):
        x = (i-6)*14.4
        box("Walnut slat", (x,-222.5,4), (9.5,12,390), woods[i%len(woods)], 2.5)
        for j in range(2):
            box("Walnut grain", (x+(j-.5)*2.1,-228.58,4+(j-.5)*49),(.35,.25,276),woods[(i+j+2)%len(woods)], .07)
    for x in (-102,102):
        box("Front frame", (x,-214,4), (9,18,420), edge, 3)
    box("Top I/O strip", (0,-176,224.9), (195,62,7), shell, 3)
    cylinder("Power", (-62,-183,228.8), 8, .8, brass)
    for i in range(2):
        box("USB-A socket", (15.5+i*24,-183,228.6), (14,6,1), edge, .8)
        box("USB-A insert", (15.5+i*24,-183,229.23), (11.7,4.1,.38), mesh, .5)
    box("USB-C", (65,-183,229), (9,3.8,.82), edge, 1)
    for y in range(19):
        box("Top vent slot", (0,-121+y*16.1,226.1),(160,2.4,.85),mesh,.38)
    for x in (-78,78):
        for y in (-168,176):
            box("Rubber foot", (x,y,-231), (40,52,15), feet, 4)
    box("Mesh side inset", (108,7,-6), (2,383,378), mesh, 4)
    for i in range(17):
        box("Side vent row", (109,6,-153+i*18),(.37,341,1.35),edge,.16)
    box("Rear I/O", (-49,218,101), (42,5,127), edge, 2)
    for z in range(7):
        box("PCI slot cover", (8,219,-32-z*14.7),(122,6,7.6),edge,.5)
    for i in range(11):
        box("Rear fan vent", (49,218.8,94+i*8),(77,2.5,1.5),mesh,.35)


def cse_846():
    # Supermicro SC846 family face, manufacturer 4U, 4 columns by 6 rows.
    steel = material("Zinc-plated enclosure", (.29,.33,.36), .76,.38)
    dark = material("Black rack frame", (.027,.034,.04), .28,.49)
    mesh = material("Black front grilles", (.008,.014,.019), .36,.51)
    latch = material("Pull handle", (.081,.094,.106), .27,.41)
    diode = material("Activity LED", (.079,.32,.11), .18,.40)
    red = material("Tray release", (.31,.032,.028), .04,.53)
    box("Steel housing", (0,11,0), (427,627,175), steel, 3.2)
    box("Front backplate", (0,-314,0), (437,26,178), dark, 2.1)
    for row in range(6):
        for col in range(4):
            x = (col-1.5)*103
            z = (row-2.5)*27.3
            box("Hot-swap tray", (x,-327,z), (100,10,24.7), mesh, 1.65)
            for vent in range(5):
                box("Vent bridge", (x-7+vent*10,-332.27,z), (3.4,.63,13.4),latch,.35)
            box("Tray pull", (x-24,-333.2,z), (18,3.5,13), latch, 1.12)
            box("Latch release", (x-33,-335.2,z), (3.1,.95,6), red, .45)
            cylinder("Activity light", (x+41,-332.2,z+5), 1.36, .87, diode, (math.pi/2,0,0),16)
    for side in (-1,1):
        for z in (-59,59):
            cylinder("Rack fixing hole", (side*214,-327,z),3.3,1.22,mesh,(math.pi/2,0,0),20)
        box("Rack handle", (side*213,-332,0), (10,13,82), dark, 2.2)
    for x in (-72,72):
        cylinder("Rear fan", (x,325,6),38,7,dark,(math.pi/2,0,0))
        for bar in range(9):
            box("Rear fan grille", (x+(bar-4)*8,329.0,6), (2.1,1.36,51),latch,.25)
    for z in (-41,15):
        box("Rear PSU module", (164,329,z), (72,5,38), dark, 1.5)
        box("IEC power socket", (159,331.9,z), (19,2.4,14),mesh,.8)


def ventilation_ring(name, radius, wall, depth, mat):
    segments = 48
    verts = []
    for z in (-depth/2, depth/2):
        for r in (radius-wall,radius):
            verts.extend(meters((r*math.cos(i*math.tau/segments),r*math.sin(i*math.tau/segments),z)) for i in range(segments))
    faces = []
    for i in range(segments):
        j = (i+1)%segments
        n = segments
        faces.extend(((n+i,n+j,3*n+j,3*n+i),(j,i,2*n+i,2*n+j),
                      (2*n+i,3*n+i,3*n+j,2*n+j),(i,j,n+j,n+i)))
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    obj = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    bevel(obj,.18,2)
    return obj


def fan_frame(size, depth, blades, colors):
    frame = material("Frame", colors[0],.07,.62)
    rotor = material("Impeller", colors[1],.08,.44)
    insert = material("Corner inserts", colors[2],.03,.73)
    screw = material("Mounting insert", (.035,.034,.033),.12,.60)
    radius = size*.482
    pitch = size-15 if size==120 else size-15.5
    ventilation_ring("Round airflow throat", radius, 2.4, depth-1.6,frame)
    for x in (-1,1):
        for y in (-1,1):
            box("Corner gusset",(x*(size/2-8),y*(size/2-8),0),(16,16,depth),frame,2)
            cylinder("Screw pocket",(x*pitch/2,y*pitch/2,depth/2-.23),2.22,.46,screw)
            if colors[0]!=colors[2]:
                cylinder("Corner damper",(x*pitch/2,y*pitch/2,depth/2-.55),5.7,1.1,insert)
                cylinder("Recess",(x*pitch/2,y*pitch/2,depth/2+.03),2.15,.42,screw)
    for i in range(4):
        angle = math.pi/4+i*math.tau/4
        reach = size*.535
        rib = box("Motor support",(math.cos(angle)*reach/2,math.sin(angle)*reach/2,-depth/2+2.7),(reach,4.1,4.5), frame, 1)
        rib.rotation_euler.z = angle
    hub = size*(.145 if blades==9 else .17)
    cylinder("Motor hub",(0,0,0),hub,depth*.79,rotor)
    for z in (-depth*.395,depth*.395):
        cylinder("Hub label",(0,0,z),hub*.79,.42,insert)
    for j in range(blades):
        angle = j*math.tau/blades
        verts = []
        steps = 7
        sweep = .9 if blades==5 else .65
        for i in range(steps+1):
            run = i/steps
            r = hub-1+(radius-hub-1.9)*run
            offset = angle+sweep*run**1.35
            chord = (.24 if blades==5 else .17) + (.36 if blades==5 else .19)*math.sin(math.pi*run*.83)
            for theta,z in ((offset,-depth*.19+run*depth*.11),(offset+chord,depth*.18-run*depth*.08)):
                verts.append(meters((r*math.cos(theta),r*math.sin(theta),z)))
        faces = [(2*i,2*i+1,2*i+3,2*i+2) for i in range(steps)]
        data = bpy.data.meshes.new("Swept blade")
        data.from_pydata(verts,[],faces)
        data.update()
        obj = bpy.data.objects.new("Swept blade",data)
        bpy.context.collection.objects.link(obj)
        data.materials.append(rotor)
        for f in data.polygons:
            f.use_smooth = True
        mod = obj.modifiers.new("Blade wall","SOLIDIFY")
        mod.thickness = .00135
        bevel(obj,.12,2)


DARK_FAN = ((.034,.040,.045),(.020,.025,.030),(.066,.077,.081))
NOCTUA_FAN = ((.71,.56,.37),(.25,.103,.057),(.105,.048,.03))


def nvme(brand, heatsink=False, backside=False):
    pcb = material("Black solder mask",(.022,.032,.033),.12,.56)
    ic = material("Silicon packages",(.014,.019,.022),.05,.54)
    label = material("Label stock",(.034,.044,.058),.02,.68)
    text = material("Marking",(.52,.56,.54),.0,.62)
    red = material("Label stripe",(.44,.039,.037),.05,.57)
    gold = material("Edge connector",(.68,.42,.092),.78,.32)
    bezel = material("Heatsink",(.062,.074,.083),.54,.48)
    width = 24.3 if heatsink else 22
    box("M.2 PCB",(0,0,-.50),(80,22,.95),pcb,.23)
    for y in range(19):
        for z in (-1.0,.01):
            box("Gold finger",(-38.1,(y-9)*1.03,z),(3.8,.61,.09),gold)
    cylinder("Retention ring",(37.8,0,.03),2.7,.25,gold)
    cylinder("Retention recess",(37.8,0,.19),1.85,.13,ic)
    for i,x in enumerate((-23,-9,7,23)):
        box("IC package",(x,0,.46),(11 if i==1 else 13,12 if i==1 else 15,0.93),ic,.12)
        for j in range(8):
            box("Passives",(x+(j-3.5)*1.26,-9.6,.18),(.58,.8,.42),gold if j%3==0 else pcb)
    if backside:
        for x in (-26,-9,8,25):
            box("Backside flash package",(x,0,-1.47),(12.3,14,.91),ic,.12)
    if heatsink:
        box("Black aluminium cover",(0,0,2.1),(74,24.3,5.5),bezel,.86)
        for j in range(5):
            box("Recessed contrast fin",(0,(j-2)*3.66,4.88),(68,.70,.38),ic,.12)
        box("Red accent",(22,6,5.11),(14,1.4,.15),red)
    else:
        box("Product label",(0,0,.96),(66,19,.25),label,.38)
        if brand=="WD SN850X":
            label.diffuse_color = (.016,.018,.019,1)
            label.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = label.diffuse_color
            box("Orange NVMe label detail",(20,3.1,1.13),(11,.86,.07),material("Brand accent",(.94,.28,.034),.0,.62),.09)
        if brand=="Samsung":
            box("Crimson series field",(11,0,1.10),(18,15,.04),red,.25)
        for i in range(13):
            box("Fine printed marks",((i%7-3)*2.1-20,(i//7)*4.7+3,1.10),(1.2,.37,.09),text,.08)


def supplier_cooler(kind):
    fin = material("Stacked aluminium fins",(.51,.55,.57),.76,.36)
    cap = material("Top cap",(.039,.049,.058),.35,.61)
    tube_m = material("Heat pipe",(.45,.24,.093),.66,.35)
    mount = material("Mounting screws",(.31,.36,.38),.72,.35)
    small = kind != "AK400"
    span = 116 if small else 124
    n = 30 if small else 44
    for i in range(n):
        pos = (i-(n-1)/2)*(2.1 if small else 2.77)
        if small:
            box("Longitudinal fin",(0,pos,1),(107,.77,45),fin,.20)
        else:
            box("Square-pattern fin",(0,12,pos),(120,45,.68),fin,.18)
            for x in (-32,0,32):
                box("Offset tooth",(x,-12,pos),(13,6,.68),fin,.12)
    box("Contact base",(0,5,-27 if small else -74),(75 if small else 45,63 if small else 44,5),mount,.65)
    if not small:
        box("Black cap",(0,12,72),(123,47,5.7),cap,1.2)
    for i in range(5 if kind=="J10" else 4):
        x=(i-(2 if kind=="J10" else 1.5))*(11.2 if small else 9.5)
        if small:
            tube("Heatpipe",[(x,-34,-10),(x,-25,-23),(x,29,-23),(x,38,-8)],2.8,tube_m)
        else:
            tube("Heatpipe",[(x,-5,67),(x,-5,-61),(x,7,-71),(x,21,-61),(x,21,67)],3,tube_m)
    before = set(bpy.context.scene.objects)
    fan_frame(60 if small else 120,25,7,DARK_FAN)
    for obj in set(bpy.context.scene.objects)-before:
        obj.location = Vector((0,-.036 if small else -.033,.001 if small else .004)) + Vector((obj.location.x,-obj.location.z,obj.location.y))
        obj.rotation_euler.rotate_axis("X",math.pi/2)
    for x in (-span*.43, span*.43):
        for y in (-27,28):
            cylinder("Spring screw",(x,y,-23 if small else -68),2.8,7.3,mount)


def power_supply():
    body=material("Phosphate steel",(.038,.044,.05),.47,.54)
    grill=material("Wire grille",(.21,.24,.26),.65,.42)
    plastic=material("Sockets",(.012,.017,.021),.06,.53)
    label=material("Label accent",(.34,.28,.13),.16,.54)
    box("ATX chassis",(0,0,0),(150,135,84),body,2)
    box("Modular panel",(0,-68,0),(148,2,82),body,.8)
    box("Rear panel",(0,68,0),(148,2,82),body,.8)
    for z,row in ((14,[-45,-23,0,23,46]),(-12,[-36,-9,22,47])):
        for x in row:
            box("Modular connector",(x,-69.3,z),(17,2,12),plastic,.6)
            for a in range(3):
                for b in (-1,1):
                    box("Connector contact cavity",(x+(a-1)*4.1,-70.21,z+b*2.9),(2.6,.2,2.3),grill,.4)
    for x in range(13):
        for z in range(6):
            if x>8 and z<4: continue
            box("Rear vent",((x-6)*9.1,69.16,(z-2.5)*9.8),(4.1,.42,4.1),plastic,.19)
    box("AC input",(49,69.34,-15),(25,1.9,18),plastic,.65)
    box("Power switch",(49,69.77,9),(12,1.1,10),grill,1.4)
    cylinder("Fan inset",(0,0,42.15),56,1,plastic,vertices=48)
    for r in (17,24,31,38,45,52):
        obj=ventilation_ring("Fan grille wire",r,.64,1.1,grill)
        obj.location.z=.0427
    for angle in (0,math.pi/2,math.pi/4, -math.pi/4):
        box("Fan grille brace",(0,0,42.85),(113,1.3,1.6),grill).rotation_euler.z=angle
    box("Power rating badge",(-74.9,3,7),(.52,84,20),label,.2)


def nas_case(kind, white=False):
    node=kind=="Node 804"
    width,height,depth=(344,307,389) if node else (222.5,224,222.5)
    body=material("Cabinet finish",(.66,.65,.61) if white else (.045,.057,.067),.38,.49)
    mesh=material("Mesh recess",(.023,.031,.035),.33,.58)
    rib=material("Perforated panel",(.49,.50,.47) if white else (.085,.107,.12),.51,.53)
    trim=material("Fasteners",(.304,.333,.34),.65,.45)
    glass=material("Dark side panel",(.033,.061,.084),.43,.22)
    box("Folded chassis",(0,2,4),(width-1.5,depth-9,height-15),body,3)
    box("Front ground",(0,-depth/2+2,1),(width,5,height-13),body,2.4)
    sections=2 if node else 1
    for section in range(sections):
        x=(section-(sections-1)/2)*width*.48
        h=height*(.73 if node else .36)
        z=-height*(.04 if node else .23)
        w=width*(.43 if node else .88)
        box("Front mesh pocket",(x,-depth/2-.54,z),(w,.63,h),mesh,1.5)
        for i in range(17 if node else 11):
            p=(i+.5)/(17 if node else 11)
            box("Front vent",(x,-depth/2-.98,z+h*(p-.5)),(w*.94,.62,1.8),rib,.16)
    for x in (-width*.33,width*.33):
        for y in (-depth*.31,depth*.32):
            box("Rubber foot",(x,y,-height/2+3.4),(30,28,8),mesh,2.6)
    if node:
        box("Clear left side at low studio exposure",(width/2-.1,7,3),(1.48,depth*.80,height*.75),glass,3)
        for i in range(14):
            box("Top filter",(0,-depth*.32+i*depth*.047,height/2-3.1),(width*.83,2.2,1.66),mesh,.38)
    else:
        for i in range(10):
            box("Side intake",(width/2-.22,0,-height*.35+i*6),(1.5,depth*.72,1.8),mesh,.33)
    cylinder("Power button",(-width*.30,-depth/2-.55,height*.35),4.8,1.46,trim,(math.pi/2,0,0))
    for j in range(2):
        box("USB port",(width*.09+j*19,-depth/2-.62,height*.35),(12,1.55,4.7),mesh,.51)
    for i in range(5 if node else 1):
        box("Rear expansion cover",(-width*.22,depth/2-1,-12-i*17),(width*.23,5,10),rib,1)
    for i in range(10):
        box("Rear ventilation",(width*.18+(i-4.5)*7,depth/2-.6,height*.13),(1.9,5,height*.35),mesh,.32)


def server_board(epyc):
    width, length = (256.5,304.8) if epyc else (244.,244.)
    pcb=material("Server board solder mask",(.027,.184,.095),.08,.54)
    plastic=material("Slot and socket plastics",(.012,.025,.031),.05,.60)
    steel=material("Nickel I/O shields",(.48,.52,.56),.77,.34)
    gold=material("Contacts",(.66,.44,.11),.78,.30)
    coat=material("Metallic heat spreader",(.14,.20,.25),.57,.48)
    silk=material("Board markings",(.44,.55,.44),.0,.62)
    box("Server PCB",(0,0,0),(width,length,1.62),pcb,.7)
    for x in (-width/2+6,width/2-6):
        for y in (-length/2+7,0,length/2-7):
            cylinder("Mounting ring",(x,y,1.02),4.4,.42,steel)
            cylinder("Mounting opening",(x,y,1.31),2.02,.16,plastic)
    socket_x,socket_y=-16,-length*.16
    socket_w,socket_d=(71,99) if epyc else (54,52)
    box("CPU retention frame",(socket_x,socket_y,3.8),(socket_w,socket_d,6),steel,1.1)
    box("CPU socket well",(socket_x,socket_y,7),(socket_w-8,socket_d-10,1.1),plastic,.57)
    for i in range(10):
        for j in range(10):
            cylinder("Socket pad",(socket_x+(i-4.5)*(socket_w-15)/10,socket_y+(j-4.5)*(socket_d-18)/10,7.63),.56,.19,gold,vertices=8)
    for y in (socket_y-socket_d/2-6,socket_y+socket_d/2+6):
        for x in (socket_x-socket_w/2+4,socket_x+socket_w/2-4):
            cylinder("Cooler fixing point",(x,y,3.6),2.7,5.6,steel)
    banks=[(width*.22+i*9.5, -length*.14) for i in range(4)]
    if epyc:
        banks=[(width*.17+i*9.5,-length*.16) for i in range(6)] + [(-width*.22-i*9.5,-length*.16) for i in range(6)]
    for i,(x,y) in enumerate(banks):
        start=-62 if epyc else -60
        box("DDR5 slot",(x,y,3.7),(6.1,130,6),plastic,.46)
        box("DIMM groove",(x,y,6.81),(1.6,123,.60),coat,.19)
        for end in (-1,1):
            box("DIMM latch",(x,y+start*end,6.2),(6.7,5.8,6.3),steel if i%2 else coat,.39)
    lanes=[16,8,16,8,16] if epyc else [16,1,4]
    for i,lane in enumerate(lanes):
        y=length*.11+i*20.32
        slot_length={16:89,8:56,4:39,1:25}[lane]
        x=-width/2+22+slot_length/2
        box("PCIe slot",(x,y,4.0),(slot_length,8,6.4),plastic,.53)
        box("PCIe groove",(x,y,7.31),(slot_length-5,1.6,.47),gold,.13)
    for y in (-length*.39,-length*.23,-length*.09):
        box("RJ45 or stacked USB housing",(-width/2+10,y,10),(19,20,19),steel,1)
        box("Rear port opening",(-width/2+.4,y,10),(.73,13,11.8),plastic,.51)
    box("VGA or service console",(-width/2+10,length*.02,8),(20,21,15),coat,1)
    for i in range(4 if epyc else 2):
        box("Paired drive ports",(width/2-7,35+i*16,6),(12,13,10),plastic,.7)
    for i in range(2):
        y=length*.08+i*26
        box("M.2 edge connector",(-width*.12+40,y,2.7),(7,23,4),plastic,.42)
        cylinder("M.2 screw pad",(-width*.12-40,y,1.6),2.8,1.47,steel)
    cylinder("CMOS battery",(width*.28,length*.29,2.7),10.25,4.7,steel)
    for i in range(16):
        x=(i-7.5)*7.2
        box("VRM choke",(x,-length*.43,3.8),(5.4,6,6),coat,.48)
        cylinder("Solid capacitor",(x,-length*.40,3),2.0,4.4,steel,vertices=16)
    for i in range(28):
        x=(i%14-6.5)*10
        y=(.38 if i<14 else .44)*length
        box("Small board components",(x,y,1.79),(3.2,2.3,1.95),plastic if i%3 else silk,.23)
    box("24-pin power header",(width*.17,-length/2+8,6.3),(48,11,11),plastic,.6)
    box("CPU power connector",(-width*.35,-length/2+9,6.4),(21,11,11),plastic,.5)
    box("BMC heatsink",(width*.30,length*.12,5.4),(29,29,8),coat,.86)
    for i in range(9):
        box("BMC fins",(width*.30+(i-4)*3.1,length*.12,10.05),(1.1,27,3),steel,.18)



def grille_marks(name, count_x, count_y, step, size, origin, mat, side=False, round_holes=False):
    verts, faces = [], []
    outline = (
        [(math.cos(i*math.tau/8)/2,math.sin(i*math.tau/8)/2) for i in range(8)]
        if round_holes else [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]
    )
    for row in range(count_y):
        for col in range(count_x):
            a = (col - (count_x-1)/2) * step[0]
            b = (row - (count_y-1)/2) * step[1]
            face = []
            for u,v in outline:
                v0,v1 = a+u*size[0], b+v*size[1]
                x,y,z = origin
                face.append(len(verts))
                verts.append(meters((x,y+v0,z+v1) if side else (x+v0,y,z+v1)))
            faces.append(face)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)


def compact_nas_case(kind):
    width, height, depth = {"N6": (305,318,353), "N3": (233,298,262), "Node 304": (250,210,374)}[kind]
    front = -depth / 2
    body = material("Satin black chassis", (.048,.051,.056), .42,.51)
    shadow = material("Vent recess", (.012,.016,.018), .18,.73)
    grille = material("Powder-coated steel", (.091,.097,.100), .41,.54)
    fastener = material("Fasteners", (.24,.26,.27), .73,.35)
    blue = material("Status indicator", (.03,.36,.78), .23,.32)
    wood = material("Walnut", (.26,.125,.055), .05,.61)
    box("Folded outer shell", (0,3,3), (width,depth-7,height-10),body,3)
    box("Front frame", (0,front+4,3), (width-1,8,height-10),body,3)
    box("Rear steel panel", (0,depth/2-2,1), (width-7,4,height-15),grille,2)
    for x in (-width*.36,width*.36):
        for y in (-depth*.36,depth*.36):
            box("Rubber foot", (x,y,-height/2+3), (29,25,6),shadow,2)
    rear = depth/2
    for z in range(7):
        for x in range(10):
            box("Rear fan vent", (width*.21+(x-4.5)*8,rear+.1,30+(z-3)*9), (4.8,.4,4.7),shadow,.5)
    box("I/O shield", (-width*.24,rear+.1,27), (width*.42,.4,24),shadow,1.4)
    for idx in range(4 if kind=="N6" else 2):
        box("Expansion slot", (-width*.23,rear+.16,3-15*idx), (width*.38,.6,10),fastener,.72)

    if kind == "Node 304":
        plate = material("Brushed aluminium front", (.063,.068,.071), .67,.37)
        box("Plain aluminium face", (0,front+.7,3), (width-3,1.5,height-12),plate,3.8)
        box("Status light", (width*.39,front-.21,-height*.35), (7,.48,1.1),blue,.23)
        for side in (-1,1):
            box("Side intake inset", (side*(width/2-.4),0,1), (1.3,depth*.56,height*.44),shadow,1.6)
            for i in range(12):
                box("Vent slat", (side*(width/2+.24),0,(i-5.5)*6.8), (.66,depth*.53,1.2),grille,.24)
        for i in range(2):
            box("Side USB Type-A", (width/2+.24,front+32+i*18,64), (.55,12,4),shadow,.58)
        return

    panel = width-19
    if kind == "N6":
        box("Upper perforated door", (0,front-.10,77), (panel,.56,122),grille,2.1)
        grille_marks("Upper mesh perforations",32,13,(8.6,8.4),(4.2,4.2),(0,front-.5,77),shadow,round_holes=True)
        box("Walnut front control strip", (0,front-.55,3), (panel,1.4,22),wood,1.5)
        grain = material("Walnut grain", (.19,.088,.035), .0,.68)
        for i in range(9):
            box("Walnut grain line", ((i%3-1)*25,front-1.28,3+(i-4)*1.8),
                (panel*(.46+(i%3)*.10),.12,.22),grain,.03)
        box("Lower air inlet recess", (0,front-.12,-76), (panel,.56,129),shadow,2)
        for i in range(24):
            obj = box("Lower diagonal intake fin", ((i-11.5)*11.5,front-.67,-76), (2.9,1,118),grille,.44)
            obj.rotation_euler.y = -.12
        z_io = 3
    else:
        z_io = -18
        box("Upper perforated aluminium cover", (0,front-.18,61), (panel,.8,119),grille,2.5)
        grille_marks("Round mesh perforations",24,11,(8.,9.4),(3.3,3.3),(0,front-.71,61),shadow,round_holes=True)
        box("Lower removable bay cover", (0,front-.3,-83), (panel,1.2,106),grille,1.9)
        for i in range(16):
            box("Lower grille slot", ((i-7.5)*12,front-.96,-83), (3.6,.33,94),shadow,1.1)
        for i in range(8):
            cylinder("Drive status LED", ((i-3.5)*10-31,front-.9,z_io),1.25,.36,blue,(math.pi/2,0,0),vertices=14)
    cylinder("Power switch", (-width*.40,front-1.65,z_io),4.2,1.18,fastener,(math.pi/2,0,0))
    for x, w, h in ((width*.24,12,4.7),(width*.31,8.5,3.1),(width*.37,3.7,3.7)):
        box("Front USB and audio", (x,front-1.42,z_io), (w,.5,h),shadow,.7)
    grille_marks("Side vent perforations",16,12,(11,10),(4.1,3.6),(width/2+.19,0,0),shadow,side=True,round_holes=True)


def compact_board(n305=False):
    width, length = (170,170) if n305 else (178,226)
    pcb = material("Purple solder mask" if n305 else "Black solder mask",
                   (.169,.05,.235) if n305 else (.027,.034,.033), .12,.60)
    steel = material("Connector shells", (.46,.49,.50), .72,.36)
    gold = material("Contacts", (.64,.39,.09), .75,.37)
    dark = material("Slot bodies and IC packages", (.021,.025,.028), .04,.57)
    sink = material("Anodised heatsink", (.082,.092,.097), .67,.41)
    blue = material("Blue USB insert", (.027,.14,.42), .14,.53)
    box("Mini-ITX PCB" if n305 else "Narrow microATX PCB", (0,0,0), (width,length,1.6),pcb,.7)
    for x in (-width/2+5,width/2-5):
        for y in (-length/2+5,length/2-5):
            cylinder("Standoff land", (x,y,.85),2.3,.16,steel,vertices=18)
    for i, (span, tall) in enumerate(((15,14),(17,16),(15,12),(17,16),(17,16),(15,11),(14,12))):
        y = -length/2+12+i*17
        box("Rear connector housing", (-width/2+8.5,y,1+tall/2), (16,span,tall),steel,.75)
        box("Rear connector opening", (-width/2+.25,y,1+tall/2), (.61,span-4,tall*.56),blue if i==3 else dark,.48)
    if n305:
        box("Soldered CPU package", (2,-25,2.2), (35,24,2.8),dark,.6)
        box("Heat spreader", (2,-25,4.1), (31,23,1.35),steel,.75)
        box("SO-DIMM edge socket", (42,-17,3.2), (9,70,4.8),dark,.57)
        for y in (-50,16):
            box("SO-DIMM retention clip", (40,y,4.25), (16,4,1.8),steel,.46)
    else:
        box("Passive CPU heatsink base", (-15,-29,3), (75,67,4),sink,1.2)
        for i in range(17):
            box("Passive heatsink fin", (-15+(i-8)*4.2,-29,12), (1.5,65,15),sink,.3)
        box("Full-size DDR4 socket", (55,-21,4.1), (8,133,6.6),dark,.65)
        for y in (-85,43):
            box("DIMM retention clip", (55,y,5.6), (9,5,7.3),steel,.5)
    box("PCIe slot shell", (-19,length/2-18,3.7), (89,8,6),dark,.6)
    box("PCIe contact slot", (-19,length/2-18,6.8), (82,1.4,.28),gold,.12)
    if not n305:
        box("PCIe x1 slot", (-51,length/2-38,3.6), (26,8,5.7),dark,.52)
    for i in range(6 if n305 else 2):
        y = -length/2+18+i*12
        box("Vertical SATA port", (width/2-6,y,4.4), (8,10.5,7),dark,.62)
        box("SATA key", (width/2-6,y,8), (4.2,6.8,.35),steel,.22)
    for i in range(2 if n305 else 1):
        y = 31+i*25
        box("M.2 socket", (43,y,2.6), (6.6,22,3.6),dark,.45)
        cylinder("M.2 standoff", (-37,y,2.85),2.55,3.8,steel,vertices=16)
    box("ATX 24-pin header", (width/2-8,-length/2+30 if not n305 else 59,6), (11,49,10),dark,.62)
    cylinder("RTC battery", (-15,length/2-51,3.3),9.9,4.1,steel)
    for center_x, center_y, count in ((-32,-29,5),(-18,10,5),(21,-49,5),(59,-53,4),(22,18,4)):
        for i in range(count):
            x = center_x+(i-(count-1)/2)*5.2
            box("Power stage or controller IC", (x,center_y,1.66), (3.9,3.3,1.72),dark,.26)
            for j in (-1,1):
                box("SMT termination", (x,center_y+j*2.15,1.11), (2.9,.63,.54),steel,.12)
    for x,y in ((29,18),(-47,33),(-41,12),(48,-56)):
        box("Board logic controller", (x,y,1.8), (9.5,8,2),dark,.33)
        for i in range(5):
            for side in (-1,1):
                box("Controller pad", (x+i*1.6-3.2,y+side*4.45,1.14),(.76,1.05,.48),steel,.08)
    for i in range(23):
        x = -44+(i%12)*8.1
        y = -length/2+8+(i//12)*8
        box("SMT component", (x,y,1.75), (4.5,3.2,1.9),dark,.23)
        if i%2==0:
            cylinder("Capacitor", (x,y+4,2.8),1.65,4,steel,vertices=14)


def kingston_sodimm():
    pcb = material("Green FR-4", (.031,.21,.115), .12,.6)
    chip = material("DRAM package", (.035,.039,.037), .1,.56)
    gold = material("Gold fingers", (.68,.41,.095), .71,.33)
    ceramic = material("Decoupling capacitor", (.38,.26,.16), .29,.56)
    box("SO-DIMM PCB", (0,2,0), (69.6,26,1),pcb,.17)
    box("Keyed edge left", (-18.275,-13,0), (33.05,4,1),pcb,.13)
    box("Keyed edge right", (17.025,-13,0), (35.55,4,1),pcb,.13)
    for side in (-1,1):
        for y in (-5.1,6.1):
            for x in (-23,-8,8,23):
                box("DRAM IC", (x,y,side*.83), (10.4,7.6,.7),chip,.21)
        pitch = 67.2 / 131
        for start,end in ((-33.6,-1.75),(-.75,33.6)):
            count=round((end-start)/pitch)
            for i in range(count):
                x = start+(i+.5)*(end-start)/count
                box("Edge contact", (x,-12.85,side*.525), (.24,3.45,.05),gold)
        for i in range(13):
            box("Small PCB component", ((i-6)*4.1,11,side*.57), (1.1,.58,.14),ceramic,.05)


def noctua_l9i():
    aluminium = material("Nickel plated fins", (.57,.59,.61), .82,.36)
    steel = material("Mounting steel", (.33,.36,.38), .76,.38)
    box("Nickel plated copper base", (0,0,2.8), (41,39,5.6),aluminium,1.3)
    for i in range(47):
        box("Low profile fin", ((i-23)*1.95,0,13.8), (.66,94,18.3),aluminium,.13)
    for x in (-37.5,37.5):
        box("Mounting bar", (x,0,2.2), (16,83,2.5),steel,1.3)
        for y in (-37.5,37.5):
            cylinder("Mounting point", (x,y,1.95),4.6,3.8,steel,vertices=18)
    for x in (-31,31):
        tube("Nickel plated heatpipe", [(x,-43,9),(x,-26,5),(x,26,5),(x,43,9)], 2.5,aluminium)
    existing = set(bpy.context.scene.objects)
    fan_frame(92,14,9,NOCTUA_FAN)
    for obj in bpy.context.scene.objects:
        if obj not in existing:
            obj.location.z += .023


def sfx_v550():
    body = material("Black steel", (.041,.045,.049), .44,.53)
    grille = material("Wire guard", (.21,.23,.25), .71,.47)
    dark = material("Ports", (.011,.014,.017), .06,.57)
    label = material("Side panel ink", (.53,.50,.44), .28,.51)
    box("SFX steel housing", (0,0,0), (125,98,62),body,1.6)
    for y in (-49.5,49.5):
        box("End panel", (0,y,0), (124,1,61),body,.6)
    cylinder("92 mm fan recess", (0,0,31.1),46,.38,dark,vertices=48)
    for radius in (13,19,25,31,37,43):
        ring = ventilation_ring("Fan guard wire",radius,.72,.72,grille)
        ring.location.z = .0314
    for angle in (0,math.pi/2,math.pi/4,-math.pi/4):
        box("Radial brace", (0,0,31.5), (89,.96,.8),grille).rotation_euler.z=angle
    for x,z,pins in ((-38,-10,5),(-13,-10,5),(13,-10,4),(39,-10,4),(-35,13,9),(7,13,5),(32,13,4)):
        box("Modular socket", (x,-50.09,z), (pins*3.1+3,.44,9.3),grille,.55)
        for i in range(pins):
            for row in (-1,1):
                box("Contact cavity", (x+(i-(pins-1)/2)*3.1,-50.36,z+row*2.35),
                    (2.1,.22,2.8),dark,.3)
    for i in range(13):
        for j in range(7):
            box("Exhaust grille", (-54+i*5.7,50.1,(j-3)*6.8), (3.4,.4,4.4),dark,.38)
    box("IEC power entry", (42,50.15,-7), (24,.95,17),dark,1.5)
    box("Mains switch", (42,50.45,12), (12,1,7),grille,.72)
    box("Side rating label", (62.55,0,0), (.2,71,22),dark,.55)
    for i,length in enumerate((30,45,38)):
        box("Model lettering", (62.69,0,(i-1)*5.5), (.08,length,1.65),label,.1)



def axial_rotor(name, x, y, z, diameter, rotor, hub_mat, blades=9, radial=False):
    radius = diameter/2
    hub = radius*(.48 if radial else .31)
    cylinder(name+" hub",(x,y,z),hub,2.4,hub_mat)
    verts, faces = [], []
    for blade in range(blades):
        offset = blade*math.tau/blades
        for step in range(7):
            t = step/6
            r = hub-1+(radius-hub-1.6)*t
            a = offset+(.49 if radial else .63)*t**1.25
            chord = (.035 if radial else .14)+(.11 if radial else .22)*math.sin(t*math.pi*.82)
            verts.extend(meters((x+r*math.cos(theta),y+r*math.sin(theta),z+rise))
                         for theta,rise in ((a,-.9+t*.5),(a+chord,.93-t*.31)))
        start = blade*14
        faces.extend((start+i,start+i+1,start+i+3,start+i+2) for i in range(0,12,2))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(rotor)
    for poly in mesh.polygons:
        poly.use_smooth = True
    solidify = obj.modifiers.new("Blade wall","SOLIDIFY")
    solidify.thickness = .00085


def workstation_gpu(edition):
    blower = edition == "4000"
    length,width,thickness = (241.3,111.76,20.32) if blower else (242,112,40) if edition=="5070" else (304,137,40)
    dark = material("Satin graphite",(.033,.039,.043),.43,.46)
    void = material("Shroud opening",(.008,.010,.013),.04,.74)
    fin = material("Exposed aluminium fins",(.25,.28,.29),.72,.43)
    alloy = material("Founders Edition aluminium",(.36,.39,.42) if edition=="5080" else (.18,.207,.22),.78,.36)
    gold = material("PCIe gold fingers",(.69,.45,.095),.78,.26)
    silver = material("PCI bracket",(.27,.29,.30),.81,.42)
    paint = material("Silkscreen",(.52,.57,.53),.08,.56)
    center_z = thickness/2
    mount_x = length/2
    flow_through = edition in ("5080", "5090")
    pcb_length = length*.28 if flow_through else length*.73
    box("Compute PCB", (0 if flow_through else length*.09,-4,-center_z+4),
        (pcb_length,width-12,1.8), dark,.65)
    if flow_through:
        box("Display daughterboard", (mount_x-12,0,-center_z+4), (17,width-14,1.8),dark,.36)
        box("PCIe daughterboard", (58,-width/2+6,-center_z+3), (78,14,1.8),dark,.36)
    if blower:
        box("Single-slot blower shroud",(0,0,0),(length-5,width-3,thickness-1.4),dark,2)
        box("Flat anodised cover",(21,0,center_z-.55),(length*.63,width-7,1.18),alloy,2)
        box("Green status inset",(12,0,center_z+.05),(53,1.2,.22),paint,.16)
        positions = [-length*.31]
        fan = 65
    else:
        fan = 85 if edition=="5070" else 105
        positions = [-length*.264,length*.264]
        box("Central sloped aluminium plate",(0,0,0),(length*.29,width-9,thickness-1.2),alloy,6)
        for y in (-width/2+4,width/2-4):
            box("Outer aluminium rail",(0,y,0),(length-13,8,thickness-1.2),alloy,3)
        for x in (-mount_x+6,mount_x-6):
            box("End cap",(x,0,0),(9,width-6,thickness-2.1),alloy,3)
        for x in positions:
            if not flow_through:
                box("Fin array support",(x,0,-1),(length*.35,width-18,18),void,1.7)
            for i in range(23):
                box("Visible cooling fin",(x+(i-11)*length*.014,0,0),(1.2,width*.78,15.8),fin,.21)
        for x in (-20,20):
            obj=box("Centre frame taper",(x,0,center_z-.34),(5,width-14,.9),dark,.22)
            obj.rotation_euler.z = x*.007
    for x in positions:
        z = center_z-1.6
        for face in (1,-1) if flow_through else (1,):
            ring = ventilation_ring("Air duct rim",fan/2+3.1,2.7,1.6,dark)
            ring.location = Vector(meters((x,0,face*(center_z-1.0))))
        if not flow_through:
            cylinder("Fan recess",(x,0,center_z-2.65),fan/2+.1,.82,void)
        axial_rotor("Radial blower" if blower else "Axial rotor",x,0,z,fan,dark,alloy,23 if blower else 9,blower)
    box("PCIe mounting bracket",(mount_x-1.1,0,0),(2.2,width,thickness),silver,.75)
    for i in range(4):
        y = (i-1.5)*22
        box("Display output socket",(mount_x+.04,y,-center_z+6),(.29,15.6,6),void,.5)
        box("Display output insert",(mount_x+.22,y,-center_z+6),(.17,10.7,.70),fin,.20)
    if not blower:
        for i in range(13):
            box("Bracket exhaust slot",(mount_x+.10,(i-6)*7.4,center_z-8),(.24,4.1,7),void,.35)
    box("PCIe connector tongue",(59,-width/2,-center_z+2),(69,4.4,1.6),dark,.29)
    for i in range(44):
        if i not in (7,8):
            box("PCIe contact",(27+i*1.48,-width/2-.65,-center_z+2.9),(1.02,2.15,.18),gold,.09)
    box("Auxiliary power socket",(12,width/2-.8,4),(20,2.1,9.1),void,.65)
    for i in range(5 if blower else 6):
        for c in (-1,1):
            box("Power pin well",(12+(i-2.5)*2.63,width/2+.30,4+c*1.65),(1.48,.21,1.48),fin,.16)


def tower_cooler(noctua):
    alu = material("Nickel plated fin stack",(.53,.56,.58),.77,.36)
    base = material("Nickel plated heat pipes",(.63,.64,.65),.81,.31)
    dark = material("Top cap",(.039,.052,.059),.42,.51)
    frame = material("Fan frame",NOCTUA_FAN[0] if noctua else (.055,.062,.066),.1,.62)
    blade = material("Fan blades",NOCTUA_FAN[1] if noctua else (.033,.039,.043),.07,.45)
    hub = material("Fan hub",NOCTUA_FAN[2] if noctua else (.22,.23,.24),.1,.46)
    width = 150 if noctua else 125
    height = 165 if noctua else 157
    towers = (0,) if noctua else (-41,15)
    fans = (-42,42) if noctua else (-13,53)
    for y in towers:
        count = 56 if noctua else 46
        pitch = (height-39)/count
        for row in range(count):
            z = 34+row*pitch
            box("Radiating fin",(0,y,z),(width if row>5 else width-21,52 if noctua else 42,.59),alu,.22)
        if not noctua:
            box("Brushed top cap",(0,y,height-3),(124,43,1.3),dark,.56)
    box("CPU contact plate",(0,0,2.7),(56 if noctua else 40,70 if noctua else 42,5.4),base,1.2)
    for x in (-31,-19,-7,7,19,31):
        a,b = (-18,18) if noctua else towers
        tube("Six millimetre heatpipe",[(x,a,height-5),(x,a,30),(x,a+4,11),(x,0,6),(x,b-4,11),(x,b,30),(x,b,height-5)],3,base)
    for y in fans:
        size = 140 if noctua else 120
        z = height-size/2
        ring = ventilation_ring("Fan air guide",size/2,5,25,frame)
        ring.rotation_euler.x = math.pi/2
        ring.location = Vector(meters((0,y,z)))
        for x in (-1,1):
            for corner in (-1,1):
                position = (x*(61 if noctua else 54),y,z+corner*(48 if noctua else 54))
                box("Fan mounting corner",position,(15,25,15),frame,2)
                cylinder("Mounting insert",(position[0],y+12.6,position[2]),2.1,.35,dark,(math.pi/2,0,0))
        existing = set(bpy.context.scene.objects)
        axial_rotor("CPU fan rotor",0,0,0,size-11,blade,hub,9 if noctua else 7)
        for obj in bpy.context.scene.objects:
            if obj not in existing:
                matrix = mathutils_matrix((0,y+7,z))
                obj.matrix_world = matrix @ obj.matrix_world
        for x in (-1,1):
            xx = x*(width/2-3)
            tube("Fan retention clip",[(xx,y-17,z-43),(xx,y-12,z-40),(xx,y+12,z+40),(xx,y+17,z+43)],.8,base)


def mathutils_matrix(position):
    from mathutils import Matrix
    return Matrix.Translation(Vector(meters(position))) @ Matrix.Rotation(math.pi/2,4,"X")


def fractal_enclosure(terra):
    w,h,d = (153,218,343) if terra else (240,566,604)
    m = material("Graphite anodized aluminium",(.065,.067,.067),.72,.40)
    dark = material("Steel enclosure",(.033,.039,.042),.41,.57)
    shade = material("Vent and port recess",(.009,.013,.015),.15,.70)
    brush = material("Brushed aluminium door",(.053,.060,.062),.73,.41)
    chrome = material("Port housing",(.27,.31,.31),.71,.41)
    front = -d/2
    feet = 20 if terra else 17
    box("Main shell",(0,3,feet/2),(w-2,d-8,h-feet),dark,2.6)
    for x in (-w*.34,w*.34):
        for y in (-d*.34,d*.34):
            box("Vibration isolated foot",(x,y,-h/2+feet/2),(24 if terra else 35,28 if terra else 45,feet),shade,3.8)
    if terra:
        walnut = material("Solid walnut",(.25,.116,.050),.07,.53)
        grain = material("Walnut figuring",(.16,.065,.028),.07,.60)
        box("Aluminium front plate",(0,front+2,29),(w,4,138),m,2.5)
        box("Solid walnut front plinth",(0,front+.6,-73),(w,5.5,35),walnut,2.2)
        for i in range(7):
            box("Walnut figuring stripe",((i%3-1)*9,front-2.21,-84+i*3.25),(w*(.62+(.12*(i%3))),.1,.32),grain,.03)
        for x,ww,hh in ((46,11.4,4.3),(25,8.5,3.0)):
            box("USB front I/O",(x,front-2.28,-73),(ww, .32,hh),shade,.68)
        cylinder("Power button",(-49,front-2.36,-73),4.4,.31,chrome,(math.pi/2,0,0))
        box("Gull-wing side panel",(w/2-.35,0,11),(1.50,d-10,h-27),m,2.1)
        grille_marks("Side milled slits",29,1,(10.6,1),(3.8,148),(w/2+.44,0,15),shade,side=True)
        other = bpy.data.objects["Side milled slits"].copy()
        other.rotation_euler.z=math.pi
        bpy.context.collection.objects.link(other)
        box("Upper plate",(0,0,h/2-.65),(w-1,d-8,1.4),m,1.5)
        for i in range(28):
            box("Top vent slot",(0,(i-13.5)*10.7,h/2+.11),(111,3.4,.15),shade,.052)
        box("Two expansion slot covers",(-w*.24,d/2+.1,7),(39,.78,105),chrome,.72)
    else:
        box("Insulated swing door",(0,front+4,8),(w-12,8,h-31),brush,3)
        box("Door seam",(w*.44,front-.16,8),(2,.42,h-50),shade,.18)
        for side in (-1,1):
            for z in range(30):
                box("Filtered front edge vent",(side*(w/2-.35),front+37,(z-14.5)*15+8),(1.12,26,4.1),shade,.38)
        box("Front I/O console",(0,front+38,h/2-.33),(w-17,68,1.5),m,2)
        for i in range(4):
            box("USB-A front I/O",(-63+i*28,front+38,h/2+.49),(13,5.3,.28),shade,.70)
        box("USB-C front I/O",(48,front+38,h/2+.49),(8.2,3.7,.28),shade,.66)
        cylinder("Power button",(70,front+38,h/2+.60),5.5,.75,chrome)
        for i in range(9):
            box("Expansion blank",(33,d/2+.1,-94+19.5*i),(138,1.2,12),chrome,.8)
    box("Rear I/O aperture",(-w*.26,d/2+.2,h*.2),(w*.38,.7,35),shade,.75)



def geometry(objects):
    batches = defaultdict(lambda: {"positions": [], "normals": []})
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for obj in objects:
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        mesh.calc_loop_triangles()
        matrix = obj.matrix_world
        normal_matrix = matrix.to_3x3().inverted().transposed()
        for triangle in mesh.loop_triangles:
            mat = mesh.materials[triangle.material_index]
            batch = batches[mat.name]
            shader = mat.node_tree.nodes.get("Principled BSDF")
            batch["color"] = list(mat.diffuse_color[:3])
            batch["metalness"] = shader.inputs["Metallic"].default_value
            batch["roughness"] = shader.inputs["Roughness"].default_value
            for loop in triangle.loops:
                vertex = mesh.vertices[mesh.loops[loop].vertex_index]
                x, y, z = matrix @ vertex.co
                nx, ny, nz = normal_matrix @ mesh.corner_normals[loop].vector
                batch["positions"].extend(round(v, 6) for v in (x, z, -y))
                batch["normals"].extend(round(v, 4) for v in (nx, nz, -ny))
        evaluated.to_mesh_clear()
    for batch in batches.values():
        vertices = {}
        positions, normals, indices = [], [], []
        for offset in range(0, len(batch["positions"]), 3):
            p = tuple(batch["positions"][offset:offset + 3])
            n = tuple(batch["normals"][offset:offset + 3])
            key = p + n
            if key not in vertices:
                vertices[key] = len(vertices)
                positions.extend(p)
                normals.extend(n)
            indices.append(vertices[key])
        batch.update(positions=positions, normals=normals, indices=indices)
    return list(batches.values())


def record(name, make, desired_mm, camera, scale):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    make()
    objects = list(scene.objects)

    # Fit the authored detail to the verified manufacturer's reference envelope.
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        if obj.type == "CURVE":
            bpy.ops.object.convert(target="MESH")
            obj = bpy.context.object
        obj.select_set(False)
    objects = list(scene.objects)
    surfaces = geometry(objects)
    vertices = [row for batch in surfaces for row in zip(*[iter(batch["positions"])] * 3)]
    lower = [min(v[i] for v in vertices) for i in range(3)]
    upper = [max(v[i] for v in vertices) for i in range(3)]
    target = meters(desired_mm)
    # Blender x/y/z maps to viewer x/z/-y.
    scale_factors = (target[0] / (upper[0] - lower[0]), target[2] / (upper[2] - lower[2]),
                     target[1] / (upper[1] - lower[1]))
    center = ((upper[0]+lower[0])/2, -(upper[2]+lower[2])/2, (upper[1]+lower[1])/2)
    root = bpy.data.objects.new("Verified outer envelope", None)
    scene.collection.objects.link(root)
    for obj in objects:
        obj.parent = root
        obj.location -= Vector(center)
    root.scale = scale_factors
    bpy.context.view_layer.update()
    surfaces = geometry(objects)
    (OUT / f"{name}.json").write_text(json.dumps({"dimensionsMm": desired_mm, "surfaces": surfaces}, separators=(",",":")))
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=str(OUT / f"{name}.glb"), export_format="GLB",
                              use_selection=True, export_animations=False)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 64
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.view_settings.exposure = -.45
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    world = bpy.data.worlds.new("Soft studio fill")
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.68, .70, .74, 1)
    background.inputs["Strength"].default_value = .75

    studio_scale = max(1, max(desired_mm)/165)
    for pos, power, size, color in [
        ((-.30,-.22,.30), 3.2, .22, (1,.93,.84)),    # warm key
        ((.30,-.20,.12), 1.1, .30, (.84,.92,1)),     # soft front fill
        ((.06,.32,.24), 6.5, .14, (.80,.90,1)),      # cool rim
        ((-.34,.20,.10), 2.4, .12, (.80,.90,1)),     # side rim
    ]:
        bpy.ops.object.light_add(type="AREA", location=Vector(pos)*studio_scale)
        light = bpy.context.object
        light.rotation_euler = (-light.location).to_track_quat("-Z","Y").to_euler()
        light.data.energy = power*studio_scale**2
        light.data.shape = "DISK"
        light.data.size = size*studio_scale
        light.data.color = color
    bpy.ops.object.camera_add(location=camera)
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (-scene.camera.location).to_track_quat("-Z","Y").to_euler()
    scene.camera.data.type = "ORTHO"
    scene.camera.data.ortho_scale = scale
    scene.render.filepath = str(OUT / f"{name}.webp")
    bpy.ops.render.render(write_still=True)


MODELS = {
    "nvidia-rtx-5090-fe": (lambda: workstation_gpu("5090"),(304.,40.,137.),(.32,-.28,.41),.391),
    "nvidia-rtx-5080-fe": (lambda: workstation_gpu("5080"),(304.,40.,137.),(.32,-.28,.41),.391),
    "nvidia-rtx-5070-fe": (lambda: workstation_gpu("5070"),(242.,40.,112.),(.28,-.23,.38),.309),
    "nvidia-rtx-4000-ada": (lambda: workstation_gpu("4000"),(241.3,20.32,111.76),(.27,-.23,.41),.309),
    "fractal-terra-graphite": (lambda: fractal_enclosure(True),(153.,218.,343.),(.43,-.54,.34),.425),
    "fractal-define7xl-solid": (lambda: fractal_enclosure(False),(240.,566.,604.),(.60,-.81,.53),.805),
    "noctua-nh-u14s-dx4677": (lambda: tower_cooler(True),(150.,165.,111.),(.27,-.37,.23),.236),
    "thermalright-peerless-120": (lambda: tower_cooler(False),(125.,157.,135.),(.25,.38,.24),.230),
    "wd-sn850x-12": (lambda: nvme("WD SN850X"),(80.,2.38,22.),(.061,-.075,.158),.108),
    "wd-sn850x-48": (lambda: nvme("WD SN850X",backside=True),(80.,3.88,22.),(.061,-.075,.158),.108),
    "noctua-nh-l9i": (noctua_l9i,(95.,37.,95.),(.13,-.19,.25),.139),
    "jonsbo-n6": (lambda: compact_nas_case("N6"),(305.,318.,353.),(.45,-.65,.42),.51),
    "jonsbo-n3": (lambda: compact_nas_case("N3"),(233.,298.,262.),(.39,-.56,.36),.425),
    "fractal-node304": (lambda: compact_nas_case("Node 304"),(250.,210.,374.),(.45,-.64,.38),.49),
    "asrock-n100m": (compact_board,(178.,20.2,226.),(.18,-.21,.39),.304),
    "cwwk-cw-nas-at-k": (lambda: compact_board(True),(170.,17.8,170.),(.17,-.22,.37),.25),
    "kingston-kvr48s40bd8": (kingston_sodimm,(69.6,2.36,30.),(.028,-.052,.101),.088),
    "coolermaster-v550-sfx": (sfx_v550,(125.,63.5,100.),(.18,-.24,.22),.177),
    "seagate-ironwolf-8": (lambda: exos(False, True),(101.85,26.11,146.99),(.19,-.24,.32),.202),
    "exos-x24-sata": (lambda: exos(False),(101.85,26.1,147.0),(.19,-.24,.32),.202),
    "exos-x24-sas": (lambda: exos(True),(101.85,26.1,147.0),(.19,-.24,.32),.202),
    "nh-d15-original": (cooler,(150.0,165.0,161.0),(.29,.39,.25),.265),
    "fractal-north": (north,(215.0,469.0,447.0),(.57,-.82,.48),.70),
    "sm-cse-846": (cse_846,(437.0,178.0,660.0),(.61,-.95,.49),.86),
    "fractal-node804": (lambda: nas_case("Node 804"),(344.,307.,389.),(.44,-.64,.41),.57),
    "jonsbo-n2-white": (lambda: nas_case("N2",True),(222.5,224.,222.5),(.39,-.52,.32),.34),
    "jonsbo-n2-black": (lambda: nas_case("N2"),(222.5,224.,222.5),(.39,-.52,.32),.34),
    "samsung-990-pro": (lambda: nvme("Samsung"),(80.,2.3,22.),(.061,-.075,.158),.108),
    "samsung-990-pro-hs": (lambda: nvme("Samsung",True),(80.,8.2,24.3),(.061,-.075,.158),.108),
    "wd-sn7100": (lambda: nvme("WD"),(80.,1.14,22.),(.061,-.075,.158),.108),
    "arctic-p12-pwm": (lambda: fan_frame(120,25,5,DARK_FAN),(120.,25.,120.),(.15,-.21,.27),.165),
    "arctic-p14-pwm": (lambda: fan_frame(140,27,5,DARK_FAN),(140.,27.,140.),(.17,-.23,.29),.189),
    "noctua-nf-a12x25": (lambda: fan_frame(120,25,9,NOCTUA_FAN),(120.,25.,120.),(.15,-.21,.27),.165),
    "deepcool-ak400": (lambda: supplier_cooler("AK400"),(127.,155.,97.),(.19,-.29,.21),.205),
    "dynatron-j10": (lambda: supplier_cooler("J10"),(118.,65.,92.4),(.16,-.23,.19),.17),
    "dynatron-a26": (lambda: supplier_cooler("A26"),(119.,65.,79.),(.16,-.23,.19),.17),
    "seasonic-focus-gx550": (power_supply,(150.,86.,140.),(.22,-.25,.25),.225),
    "supermicro-h13ssl-nt": (lambda: server_board(True),(256.5,20.2,304.8),(.24,-.31,.53),.43),
    "asrock-b650d4u": (lambda: server_board(False),(244.,20.2,244.),(.22,-.28,.45),.345),
}
for name in sys.argv[sys.argv.index("--")+2:] or MODELS:
    record(name,*MODELS[name])

