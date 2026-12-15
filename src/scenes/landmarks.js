import { CylinderGeometry } from 'three'
import { model, randomSequence, rock, round, tau } from './world.js'

const drum = new CylinderGeometry(1,1,1,48)
const marble = 0xfff2d5, ochre = 0xd6a469, cinnabar = 0xc62c22, gold = 0xffbc3e
const pine = 0x155752, dark = 0x152348

// The Hall of Prayer has three circular roofs. Each strip follows the changing
// slope of the eaves, with alternate ridges catching the sunlight.
function roof(hall, bottom, radius, rise, upper) {
  const rings = [[1,0],[.96,.08],[.8,.22],[.58,.46],[.32,.71],[0,1]]
  function point(i,[r,h]) {
    const a = tau*i/96
    const distance = upper + (radius-upper)*r
    return [distance*Math.sin(a),bottom+h*rise+(i%2)*.022,distance*Math.cos(a)]
  }
  for (let i = 0; i < 96; i++) {
    for (let j = 1; j < rings.length; j++) {
      const lo = rings[j-1], hi = rings[j]
      hall.quad(i%2 ? 0x164989 : 0x1467ad,point(i,lo),point(i+1,lo),point(i+1,hi),point(i,hi))
    }
  }
  hall.add(drum,dark,[0,bottom-.045,0],[radius,.09,radius])
  hall.add(drum,gold,[0,bottom-.016,0],[radius+.008,.037,radius+.008])
}

export function beijing(scene) {
  const hall = model()
  const band = (color,y,r,h) => hall.add(drum,color,[0,y,0],[r,h,r])
  for (let i = 0; i < 3; i++) {
    const y = -2.68+i*.25, r = 3.66-i*.39
    band(0xccb69e,y+.12,r,.26)
    band(marble,y+.22,r+.05,.09)
    for (let j = 0; j < 48; j++) {
      const a = tau*j/48
      if (j%12 < 2 || j%12 === 11) continue
      const post = (angle,h) => [(r-.08)*Math.sin(angle),y+h,(r-.08)*Math.cos(angle)]
      hall.box(marble,post(a,.41),[.095,.39,.095],a)
      if (j%12 !== 10) hall.beam(marble,post(a,.49),post(a+tau/48,.49),.036)
    }
  }
  for (let i = 0; i < 9; i++) hall.box(marble,[0,-2.67+i*.085,3.99-i*.153],[1.48,.12,.18])
  for (const x of [-.78,.78]) hall.beam(ochre,[x,-2.58,4.1],[x,-1.81,2.7],.084)
  band(0x601931,-1.18,1.83,1.54)
  for (let i = 0; i < 24; i++) {
    const a = (i+.5)*tau/24
    const post = (r,y) => [r*Math.sin(a),y,r*Math.cos(a)]
    hall.beam(cinnabar,post(2.01,-1.94),post(2.01,-.4),.08)
    hall.beam(gold,post(2.01,-.67),post(2.01,-.61),.09)
    hall.box(0x982423,post(1.83,-1.14),[.41,1.32,.065],a)
    for (let k = 0; k < 4; k++) hall.box(ochre,post(1.87,-.76-k*.14),[.34,.04,.048],a)
  }
  for (const [y,r] of [[-.12,2.52],[1.04,2.04],[2,1.49]]) {
    band(cinnabar,y-.38,r*.77,.65)
    band(0x076865,y-.255,r*.87,.29)
    band(gold,y-.38,r*.88,.043)
    for (let j = 0; j < 32; j++) {
      const a = tau*j/32
      hall.box(j%2 ? cinnabar : gold,[r*.87*Math.sin(a),y-.224,r*.87*Math.cos(a)],[r*.072,.17,r*.105],a)
    }
    roof(hall,y,r,y === 2 ? 1.06 : .78,y === 2 ? .068 : r*.5)
  }
  band(gold,3.06,.147,.08)
  hall.add(round,gold,[0,3.22,0],[.127,.155,.127])
  hall.beam(gold,[0,3.28,0],[0,3.59,0],.055,0)

  // A pair of lanterns marks the steps up to the hall.
  for (const s of [-1,1]) {
    const x = 2.14*s, z = 3.05, lamp = x-.45*s
    hall.beam(dark,[x,-2.7,z],[x,-.78,z],.052)
    hall.beam(dark,[x,-.88,z],[x-.59*s,-.88,z],.046)
    hall.add(round,gold,[x,-.745,z],[.09,.11,.09])
    hall.beam(gold,[lamp,-.88,z],[lamp,-1.77,z],.022)
    hall.add(round,0xff3014,[lamp,-1.31,z],[.214,.272,.214])
    for (const y of [-1.05,-1.57]) hall.beam(gold,[lamp,y-.04,z],[lamp,y+.04,z],.12)
  }

  // Cypress and autumn foliage along the terrace.
  const random = randomSequence(95)
  for (const s of [-1,1]) for (let i = 0; i < 6; i++) {
    const x = s*(3.54+.8*random()), z = -4.6+i*1.24
    const y = -.95+random()
    hall.beam(0x64302e,[x,-2.72,z],[x,y+.2,z],.115,.064)
    for (let j = 0; j < 6; j++) {
      const a = j*2.4
      const top = [x+.45*Math.sin(a),y+j*.19,z+.37*Math.cos(a)]
      hall.beam(0x64302e,[x,y-.5,z],top,.067,.026)
      hall.add(round,i%3 ? (j%2 ? pine : 0x218366) : (j%2 ? 0xe14812 : 0xff8914),top,[.84-j*.05,.36,.65])
    }
  }
  const temple = hall.mesh(scene)
  temple.castShadow = temple.receiveShadow = true
}

function column(stone,x,z) {
  for (let i = 0; i < 24; i++) {
    const point = (j,y,r) => {
      const a = j*tau/24
      const radius = j%2 ? r*.932 : r
      return [x+radius*Math.sin(a),y,z+radius*Math.cos(a)]
    }
    stone.quad(marble,point(i,-1.28,.214),point(i+1,-1.28,.214),point(i+1,1.28,.164),point(i,1.28,.164))
  }
  stone.beam(ochre,[x,1.2,z],[x,1.29,z],.183)
  stone.beam(marble,[x,1.28,z],[x,1.43,z],.17,.275)
  stone.box(marble,[x,1.48,z],[.56,.115,.56])
}

export function athens(scene) {
  const stone = model()
  const random = randomSequence(84)
  // A rocky outcrop supports the steps. Leave the gaps between the columns
  // open so the interior and the opposite colonnade appear as the camera turns.
  for (let i = 0; i < 36; i++) {
    const a = i*tau/36
    const h = .84+random()*.49
    stone.add(rock,i%3 ? 0xc99374 : 0xefbb82,[3.58*Math.sin(a),-2.78,2.94*Math.cos(a)],[.91,h,.87])
  }
  stone.box(0xc1926e,[0,-2.38,0],[6.7,.97,5.94])
  for (let i = 0; i < 4; i++) {
    stone.box(i%2 ? marble : 0xdecaa8,[0,-1.84+i*.162,0],[6.7-i*.25,.17,5.93-i*.25])
  }
  stone.box(0xc6a987,[0,.13,0],[3.54,2.82,2.53])
  for (const s of [-1,1]) {
    for (let i = 0; i < 8; i++) column(stone,(i-3.5)*.75,s*2.25)
    for (let i = -2; i <= 2; i++) column(stone,s*2.625,i*.75)
    stone.box(0x845b3f,[0,-.21,s*1.28],[1.52,2.15,.06])
    stone.box(0x392b37,[0,-.32,s*1.32],[1.15,1.94,.06])
  }
  stone.box(0xffe7bb,[0,1.72,0],[5.86,.4,5.09])
  stone.box(ochre,[0,2.08,0],[5.9,.32,5.1])
  stone.box(marble,[0,2.29,0],[6.09,.14,5.32])
  for (const s of [-1,1]) {
    for (let i = -7; i <= 7; i++) stone.box(marble,[i*.396,2.07,s*2.56],[.215,.32,.095])
    for (let i = -6; i <= 6; i++) stone.box(marble,[s*2.96,2.07,i*.39],[.095,.32,.215])
    stone.triangle(0xf8cc86,[-3,2.36,s*2.61],[3,2.36,s*2.61],[0,3.27,s*2.61])
    stone.quad(0xe9ae7a,[0,3.27,2.62],[0,3.27,-2.62],[s*3.05,2.36,-2.62],[s*3.05,2.36,2.62])
    for (const x of [-3.05,3.05]) stone.beam(marble,[x,2.36,s*2.63],[0,3.27,s*2.63],.091)
    // Carved stone reliefs under the pediment.
    for (let i = -5; i <= 5; i++) {
      const h = .615-.093*Math.abs(i)
      stone.add(rock,marble,[i*.422,2.37+h*.36,s*2.64],[.196,h*.45,.126])
      stone.add(rock,marble,[i*.422,2.37+h*.82,s*2.64],[.094,h*.184,.1])
    }
    for (let i = 0; i < 5; i++) {
      const x = s*(3.65+random()*.71), z = -3.2+i*1.49
      const h = 1.05+random()
      stone.add(round,i%2 ? pine : 0x68803e,[x,h-2.49,z],[.37,h,.43])
      stone.add(round,0x546f37,[x,-2.26,z],[.78,.62,.98])
      for (let j = 0; j < 6; j++) {
        stone.add(rock,j%2 ? 0xdb467d : 0x829942,[x+random()-.5,-1.89+random()*.2,z+random()-.5],[.2,.16,.24])
      }
    }
  }
  const temple = stone.mesh(scene)
  temple.castShadow = temple.receiveShadow = true
}
