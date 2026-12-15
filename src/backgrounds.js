// A 1440 × 900 drawing, grouped into layers that can move as a unit.
// Only the chosen pattern is constructed. The paths stay fixed between changes.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const point = (x, y) => Math.round(x) + ' ' + Math.round(y)
const line = (d, opacity = 1, width = 1) => ({ d, opacity, 'stroke-width': width })
const dot = (x, y) => 'M' + point(x, y) + 'h0'
const ring = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-r*2} 0`

function water() {
  // The reflected arcs flatten towards the far shore. A few shorter strokes catch the light.
  function ripple(i) {
    const r = 100 + i * 38 + i * i * 2
    const h = r * .172
    const x = 1020 + Math.sin(i * 1.7) * 32
    const y = 538 + i * 2
    const p = (u, v) => point(x + u * r, y + v * h)
    return 'M' + p(-1, 0) + ' C' + p(-.98,-.78) + ' ' + p(-.36,-.83) + ' ' + p(.06,-.94)
      + ' S' + p(1,-.6) + ' ' + p(1,0) + ' S' + p(.5,1.09) + ' ' + p(.04,1)
      + ' S' + p(-1,.72) + ' ' + p(-1,0)
  }
  const rings = repeat(13, ripple)
  return [[line(rings, .72), { ...line(rings, .8, 2.4), 'stroke-dasharray': '84 390 37 270 158 710' }]]
}

function mesh() {
  const sample = (u, v) => {
    const x = u * 1730 - 150
    const y = 450 + 290 * v + 145 * Math.sin(u * 7 + v * 2) - 178 * Math.cos(u * 4 - v)
    return point(x + 88 * Math.sin(4 * u + 2 * v), y)
  }
  const curve = (steps, position) => 'M' + repeat(steps + 1, i => position(i / steps) + ' ')
  return [[
    line(repeat(25, row => curve(85, u => sample(u, row / 24))), .88),
    line(repeat(64, col => curve(16, v => sample(col / 63, v))), .56),
  ]]
}

function stars() {
  const sky = [[-30,166],[93,241],[153,114],[278,156],[93,241],[58,383]]
  const east = [[737,93],[815,194],[980,123],[910,42],[815,194],[771,338],[669,378]]
  const west = [[1033,620],[1190,559],[1295,406],[1228,325],[1430,236],[1295,406],[1382,563],[1520,594]]
  const south = [[-40,636],[124,730],[246,642],[326,756],[472,800],[405,951]]
  const points = [sky, east, west, south]
  const chain = points.map(group => 'M' + group.map(pair => pair.join(' ')).join(' ')).join('')
  const dust = n => repeat(n, i => dot(720 + 810 * Math.sin(7*i+n),450 + 516 * Math.cos(11*i+n)))
  const nodes = points.flat().map(([x, y]) => dot(x, y)).join('')
  return [
    [line(dust(125), .86, 2.5), line(chain), line(nodes, .22, 17), line(nodes, 1, 6)],
    [line(dust(46), 1, 4.5)],
  ]
}

function blueprint() {
  const grid = gap => repeat(Math.ceil(1650 / gap), i => `M${i*gap} -40v1040M-40 ${i*gap}h1700`)
  const handles = [[-70,580],[554,930],[715,128],[1350,160]]
  return [[
    line(grid(32), .26), line(grid(160), .38),
    line(ring(1024,352,248) + ring(1024,352,276) + 'M748 352h552M1024 76v552', .84),
    { ...line('M-70 580 554 930M715 128 1350 160M736 96h576v544H736z'), 'stroke-dasharray': '8 7' },
    line('M-70 580C554 930 715 128 1350 160', 1, 1.9),
    line(repeat(4, i => ring(...handles[i], 6)), 1, 2),
  ]]
}

function depth() {
  const floor = repeat(31, i => `M720 414L${(i-15)*280 + 720} 1100`)
    + repeat(16, i => `M-200 ${446 + i*i*3}h1840`)
  const cube = 'm0 0 106 -58 106 58v124l-106 58 -106 -58z m0 0 106 58 106 -58m-106 58v124'
  const gem = 'm0 0 86 104 -86 126 -86 -126z m0 0 23 147 -23 83m-86 -126 109 43 63 -43'
  return [
    [line(floor, .63), line('M650 110' + cube + 'M1310 238' + gem, .95, 1.25)],
    [line('M160 480' + gem + 'M1186 590' + cube, 1, 1.6)],
  ]
}

// Each portfolio entry can pick a motif for the "By project" setting.
function tide() {
  return [[line(repeat(20, i => `M-80 ${485+i*15}q220 ${-168+i*13} 430 0t430 0 430 0 430 0`), .85)]]
}
function network() {
  const nodes = [[-80,642],[235,642],[668,422],[880,124],[1230,521],[1550,328]]
  const route = 'M-80 642H235C487 642 465 422 668 422S734 124 880 124C1200 124 967 521 1230 521S1340 328 1550 328'
  const dots = nodes.map(([x,y]) => dot(x,y)).join('')
  return [[line(route,.22,8),line(route,1,2),line(dots,.26,36),line(dots,1,12),
    line(nodes.map(([x,y]) => ring(x,y,28)).join(''))]]
}
function isometric() {
  const grid = repeat(32, i => `M-160 ${i*62-1000}l1760 1016M1600 ${i*62-1000}l-1760 1016`)
  return [[line(grid, .7), line('M-110 450l640 370 584 -337 390 225', 1, 3)]]
}
function circuit() {
  const traces = repeat(9,i => `M-70 ${510+i*18}h${475+i*8}l150 150h280l390 -390h330`)
  const joints = repeat(9, i => dot(835+i*8,660+i*18) + dot(1225+i*8,270+i*18))
  return [[line(traces,.84,1.35),line(joints,1,7)]]
}
function contours() {
  const hills = repeat(25, i => `M${348+i*26} -60c-310 330 248 329 -99 584s-64 334 -394 510`)
  return [[line(hills), line(hills, .3, 3)]]
}
function trails() {
  return [[line(repeat(16, i => `M-70 ${870-i*25}C${700+i*30} 1070 780 ${-230+i*12} 1570 ${140+i*34}`), 1, 1.6)]]
}

export const patterns = { water, mesh, stars, blueprint, depth, tide, network, isometric, circuit, contours, trails }
