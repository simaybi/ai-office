import { meetingAnalystId, roomFor, rooms } from "./definitions.js";
import { createOfficeWalk } from "./office-walk.js";
import { getLanguage, t } from "./i18n.js";

const radians = Math.PI / 180;
const roomWidth = 4.55;
const roomDepth = 3.52;
const columnSpacing = 5.62;
const rowSpacing = 4.44;
const firstRow = 4.90;
const officeWidth = 17.72;
const defaultYaw = -18 * radians;
const defaultPitch = 41 * radians;
const directorSize = { width: 4.75, depth: 5.55 };
export const meetingId = "vardiya:meeting";
export const themeLampId = "vardiya:theme-lamp";
export const ideaBoardId = "vardiya:ideas";
export const ideaColors = ["#efce72", "#a8bf8e", "#e3a28f", "#9bbec3", "#deb6ca", "#e6bc85"];
const seatOffsets = [-1.25, 0, 1.25];
export const meetingSeats = seatOffsets.length * 2;
const meetingArea = { id: meetingId, pane: "meeting-pane", name: "Toplantı Odası", x: 0, z: -.76, width: 5.45, depth: 5.95, labelZ: .69 };
const meetingTable = { x: meetingArea.x - .20, z: meetingArea.z + .06 };
const analystSeat = { x: meetingTable.x + 2.22, z: meetingTable.z };
const ideaBoard = { x: officeWidth / 2 + .004, z: .92 };
const boardSurface = { width: 2.52, height: 1.32, y: 1.63 };
const boardWall = { width: 2.98, height: 2.42 };
const noteSize = { width: .489, height: .45, depth: .030, base: .140 };
const sharedRooms = [
  meetingArea,
  { id: ideaBoardId, pane: "ideas-pane", name: "Fikir Köşesi", x: columnSpacing, z: -.76, labelZ: 3.72 },
];
const neonSize = { width: 1.89, height: .90 };
const finishes = { wall: "#985042", clay: "#89473b", frame: "#252a27", oak: "#bd956b", paleOak: "#e2c79f", stone: "#ded5c4", green: "#365645" };
const chairOffset = { x: -.36, z: -.78 };
const monitorOffset = .56;
const deskLamp = { x: 1.22, y: 1.24, z: .20 };
const motions = { head: 2, display: 3, idleHead: 4, idleEye: 5, idleFoot: 6, idleHand: 7, directorHead: 8 };
const idle = { cycle: 6.8, duration: 3.5, frameDelay: 90 };
const vertexSize = 13;
const brickAlongX = 2 * Math.PI;
const brickAlongZ = 2.5 * Math.PI;
const themes = {
  director: { wall: "#747d99", floor: "#e2c393", rug: "#bd8b50", detail: "#f1d59b" },
  article: { wall: "#b99b64", floor: "#dfc399", rug: "#ae865b", detail: "#edcf8f" },
  social: { wall: "#ab746b", floor: "#dfbea1", rug: "#a65e56", detail: "#edb8a0" },
  youtube: { wall: "#7788a3", floor: "#e2c5a1", rug: "#677d9b", detail: "#abc2cd" },
  dub: { wall: "#928099", floor: "#e1c6a3", rug: "#80708b", detail: "#cab7d5" },
  data: { wall: "#879788", floor: "#dfc6a5", rug: "#718977", detail: "#bac5a6" },
  editor: { wall: "#a88877", floor: "#e3c6a1", rug: "#9d7d72", detail: "#ecc6ad" },
  research: { wall: "#758b80", floor: "#e0c6a1", rug: "#648272", detail: "#bdcca9" },
  roadmap: { wall: "#a1849b", floor: "#e3c6a4", rug: "#94798d", detail: "#e2bfd0" },
  ideas: { wall: "#96849a", floor: "#e3c6a3", rug: "#8d7893", detail: "#d8bed1" },
  studio: { wall: "#8790a0", floor: "#e2c4a0", rug: "#76899b", detail: "#b2c3ca" },
};

const rgb = color => [1, 3, 5].map(index => Number.parseInt(color.slice(index, index + 2), 16) / 255);
const shade = (color, factor) => "#" + rgb(color).map(channel => Math.round(Math.min(1, channel * factor) * 255).toString(16).padStart(2, "0")).join("");
const mix = (a, b, ratio) => "#" + rgb(a).map((channel, i) => Math.round((channel * (1 - ratio) + rgb(b)[i] * ratio) * 255).toString(16).padStart(2, "0")).join("");
const normalize = vector => {
  const length = Math.hypot(...vector) || 1;
  return vector.map(value => value / length);
};

class Geometry {
  data = [];
  obstacles = [];
  motion = 0;
  pivot = [0, 0];

  constructor(coarse = false) {
    this.coarse = coarse;
  }

  face(points, color, brickAngle = 0) {
    const [a, b, c, d] = points;
    for (const [position, normal, uv = this.pivot] of [a, b, c, a, c, d]) {
      this.data.push(...position, ...normal, ...color, this.motion, ...uv, brickAngle);
    }
  }

  solid(x, y, z, w, h, d, color, radius = 0, wall = false, brickAngle = 0) {
    this.box(x, y, z, w, h, d, color, radius, brickAngle);
    this.obstacles.push({ x, z, width: w, depth: d, wall });
  }

  box(x, y, z, w, h, d, hex, radius = 0, brickAngle = 0) {
    const center = [x, y, z];
    const half = [w / 2, h / 2, d / 2];
    const color = rgb(hex);
    const round = Math.min(radius, ...half);
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      const ticks = k => {
        const extent = half[k];
        if (!round) return [-extent, extent];
        if (this.coarse) return [-extent, -extent + round, extent - round, extent];
        return [-extent, -extent + round * .35, -extent + round, extent - round, extent - round * .35, extent];
      };
      const uu = ticks(u);
      const vv = ticks(v);
      for (const direction of [-1, 1]) {
        const point = (i, j) => {
          const p = [0, 0, 0];
          p[axis] = half[axis] * direction;
          p[u] = uu[i];
          p[v] = vv[j];
          let normal = [0, 0, 0];
          normal[axis] = direction;
          if (round) {
            const inner = p.map((value, k) => Math.max(-half[k] + round, Math.min(half[k] - round, value)));
            normal = normalize(p.map((value, k) => value - inner[k]));
            for (let k = 0; k < 3; k++) p[k] = inner[k] + round * normal[k];
          }
          return [p.map((value, k) => value + center[k]), normal];
        };
        for (let i = 0; i < uu.length - 1; i++) {
          for (let j = 0; j < vv.length - 1; j++) {
            const points = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
          this.face(direction < 0 ? points.reverse() : points, color, brickAngle);
          }
        }
      }
    }
  }

  sphere(x, y, z, w, h, d, hex, segments = 10, rings = 6) {
    const color = rgb(hex);
    const point = (i, j) => {
      const latitude = Math.PI * j / rings;
      const longitude = 2 * Math.PI * i / segments;
      const n = [Math.sin(latitude) * Math.cos(longitude), Math.cos(latitude), Math.sin(latitude) * Math.sin(longitude)];
      return [[x + w * n[0], y + h * n[1], z + d * n[2]], n];
    };
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < rings; j++) {
        this.face([point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)], color);
      }
    }
  }

  flat(points, hex) {
    this.face(points.map(position => [position, [0, 0, 1]]), rgb(hex));
  }

  decal(points) {
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    this.face(points.map((position, index) => [position, [0, 0, 1], uv[index]]), [1, 1, 1]);
  }

  arm(from, to, radius, hex) {
    const axis = normalize(to.map((value, index) => value - from[index]));
    const across = normalize([axis[2], 0, -axis[0]]);
    const up = [axis[1] * across[2], axis[2] * across[0] - axis[0] * across[2], -axis[1] * across[0]];
    const edge = (point, step) => {
      const angle = step * Math.PI / 3;
      const normal = across.map((value, index) => value * Math.cos(angle) + up[index] * Math.sin(angle));
      return [point.map((value, index) => value + normal[index] * radius), normal];
    };
    const color = rgb(hex);
    for (let i = 0; i < 6; i++) this.face([edge(from, i), edge(from, i + 1), edge(to, i + 1), edge(to, i)], color);
  }
}

function foliage(g, x, y, z, height, spread, green, turn) {
  const count = g.coarse ? 7 : 10;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4 + turn;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const length = spread * (.48 + (i % 4) * .16);
    const tipY = y + height * (.28 + (i % 5) * .16);
    const middle = [x + dx * length * .59, tipY + height * .16, z + dz * length * .59];
    const base = [x + dx * .023, y, z + dz * .023];
    const tip = [x + dx * length, tipY, z + dz * length];
    const width = length * .27;
    const color = shade(green, .86 + (i % 5) * .082);
    for (const side of [-1, 1]) {
      const normal = [dx * .20 - dz * side * .55, .77, dz * .20 + dx * side * .55];
      const edge = (along, span, lift) => [x + dx * length * along - dz * width * side * span,
        y + (tipY - y) * along + height * lift, z + dz * length * along + dx * width * side * span];
      const upper = edge(.77, .73, .12);
      const leafColor = rgb(shade(color, side > 0 ? 1.08 : .89));
      g.face([base, edge(.39, .97, .12), upper, middle].map(point => [point, normal]), leafColor);
      g.face([middle, upper, tip, tip].map(point => [point, normal]), leafColor);
    }
  }
}

function plant(g, x, z, height, pot, green, base = 0) {
  const size = Math.min(.48, .19 + height * .20);
  if (!base) g.sphere(x + .060, .049, z + .065, size * .70, .007, size * .57, "#a79b80", 7, 2);
  const potHeight = size * .72;
  const y = base + .045 + potHeight / 2;
  if (base) g.box(x, y, z, size, potHeight, size, pot, .027);
  else g.solid(x, y, z, size, potHeight, size, pot, .049);
  g.box(x, y + potHeight / 2, z, size * 1.05, .043, size * 1.05, shade(pot, 1.10), .015);
  g.box(x, y + potHeight / 2 + .024, z, size * .81, .018, size * .81, "#625343");
  const root = y + potHeight / 2 + .027;
  foliage(g, x, root, z, height * .72, height * .36, green, x + z);
  if (height > .76) {
    g.box(x, root + height * .22, z, .043, height * .44, .043, "#756043");
    foliage(g, x, root + height * .39, z, height * .60, height * .31, shade(green, 1.06), z - x);
  }
}

function workstation(g, x, z, theme, index) {
  const oak = "#b98258";
  const lightOak = "#dfab75";
  const metal = "#655451";
  g.sphere(x + .08, .045, z + .04, 1.53, .01, .55, mix(theme.floor, "#594134", .17));
  for (const dx of [-1, 1]) {
    for (const dz of [-.26, .26]) g.box(x + dx * 1.18, .48, z + dz, .12, .87, .13, metal, .025);
  }
  g.solid(x, .92, z, 2.73, .14, .81, oak, .055);
  g.box(x, 1.006, z, 2.73, .07, .83, lightOak, .035);
  g.box(x + 1.05, .74, z, .49, .27, .67, "#d7a375", .04);
  g.box(x + 1.05, .77, z + .345, .16, .027, .045, metal, .01);
  const screenX = x + monitorOffset;
  g.box(screenX, 1.08, z + .18, .42, .06, .32, metal, .03);
  g.box(screenX, 1.20, z + .17, .12, .24, .09, metal, .025);
  g.box(screenX, 1.41, z + .16, .93, .48, .12, "#514b4d", .05);
  g.box(screenX, 1.42, z + .091, .82, .385, .024, "#3a464d", .012);
  g.box(screenX, 1.40, z + .076, .11, .017, .010, "#677b79", .005);
  g.box(screenX, 1.33, z + .223, .56, .067, .015, "#3b363b", .008);
  g.box(screenX, 1.33, z + .233, .43, .021, .010, "#80766f", .004);
  g.box(x + chairOffset.x, 1.056, z - .25, .68, .042, .20, "#eadab6", .016);
  for (let j = 0; j < 8; j++) g.box(x + chairOffset.x + (j - 3.5) * .073, 1.081, z - .25, .045, .012, .105, "#ab8970");
  g.box(x + .16, 1.074, z - .26, .106, .07, .145, theme.detail, .033);
  if (index % 4 === 1) {
    g.box(x + .95, 1.19, z + .05, .21, .30, .10, "#583f3a", .035);
    g.box(x + .95, 1.194, z + .105, .165, .23, .020, "#cfab89", .009);
    g.box(x + .95, 1.061, z + .05, .30, .045, .26, "#98715d", .014);
  } else if (index % 4 === 2) {
    g.box(x + .97, 1.066, z + .08, .36, .054, .30, "#8a9db5", .025);
    for (const dx of [-.10, .02, .13]) {
      g.box(x + .95 + dx, 1.102, z + .10, .074, .018, .11, dx > 0 ? "#dd9a79" : "#e4cc9d", .007);
    }
  } else {
    g.box(x + .94, 1.07, z + .11, .37, .07, .29, index % 4 === 3 ? "#d5816b" : "#8a9db5", .025);
    g.box(x + .94, 1.103, z + .13, .31, .015, .23, "#f1dfbd");
  }
  g.box(x - 1.01, 1.12, z + .15, .19, .18, .18, theme.detail, .055);
  g.box(x - 1.01, 1.216, z + .15, .12, .014, .12, "#8c5a46", .014);
  // Masa lambası: pirinç taban ve küp abajur. Küp renği gölgelendiricide ışık işaretidir, karanlık modda yanar.
  g.box(x - deskLamp.x, 1.056, z + deskLamp.z, .15, .026, .15, "#b8903f", .012);
  g.box(x - deskLamp.x, 1.10, z + deskLamp.z, .018, .075, .018, "#b8903f", .006);
  g.box(x - deskLamp.x, deskLamp.y, z + deskLamp.z, .20, .20, .20, "#fffbd5", .03);
}

function workingDisplay(g, x, z) {
  const screenX = x + monitorOffset;
  g.box(screenX, 1.42, z + .079, .80, .373, .017, "#254f56", .008);
  g.box(screenX, 1.56, z + .068, .75, .059, .009, "#689999");
  for (let line = 0; line < 3; line++) {
    const width = .20 + line * .106;
    g.box(screenX - .305 + width / 2, 1.47 - line * .070, z + .066, width, .016, .009, "#e4ca83");
  }
  g.motion = motions.display;
  g.box(screenX + .07, 1.315, z + .064, .14, .015, .011, "#a6d4ad", .004);
  g.box(screenX, 1.33, z + .240, .15, .025, .011, "#ffd38d", .004);
  g.motion = 0;
}

function bookcase(g, x, z, tall, theme) {
  const width = tall ? 1.32 : .78;
  const levels = tall ? 4 : 2;
  const shelf = .38;
  const height = levels * shelf + .13;
  g.solid(x, height / 2 + .045, z, width, height, .57, "#68483a", .035);
  for (let row = 0; row < levels; row++) {
    const base = .14 + row * shelf;
    g.box(x, base + .154, z + .29, width - .12, .29, .035, "#4a3938");
    g.box(x, base - .018, z + .31, width, .07, .105, "#bc8c5f", .025);
    const count = tall ? 8 : 4;
    for (let i = 0; i < count; i++) {
      const bookHeight = .16 + ((i + row) % 4) * .04;
      const color = [theme.detail, "#d8a468", "#a96d61", "#839db0"][(i + row * 3) % 4];
      const spine = x + (i - (count - 1) / 2) * .13;
      g.box(spine, base + bookHeight / 2 + .02, z + .325, .106, bookHeight, .075, color, .012);
      g.box(spine, base + bookHeight * .73 + .01, z + .367, .075, .014, .013, "#f1dab0");
    }
  }
  g.box(x, height + .05, z, width + .06, .08, .64, "#c69765", .03);
}

function dashboard(g, x, y, z, theme) {
  g.box(x, y, z, 2.36, 1.20, .12, "#503d3b", .055);
  g.box(x, y, z + .068, 2.21, 1.03, .023, "#e9d7ad", .009);
  g.box(x - .68, y + .29, z + .088, .68, .28, .03, "#b76358", .015);
  g.flat([[x - .76, y + .20, z + .113], [x - .58, y + .29, z + .113],
          [x - .76, y + .38, z + .113], [x - .76, y + .38, z + .113]], "#fff0d2");
  for (let i = 0; i < 3; i++) g.box(x + .26, y + .36 - i * .115, z + .09, .91 - i * .15, .033, .018, theme.wall);
  g.box(x, y - .37, z + .09, 1.93, .024, .02, "#927c68");
  for (const [i, value] of [.13, .21, .16, .25, .33, .19, .37, .41].entries()) {
    g.box(x - .85 + i * .238, y - .35 + value / 2, z + .1, .14, value, .042, i < 4 ? theme.wall : "#b76358", .011);
  }
}

function notes(g, x, y, z, theme, width = 1.85) {
  g.box(x, y, z, width, .98, .10, "#644739", .048);
  g.box(x, y, z + .057, width - .14, .83, .033, "#e5c296");
  for (let i = 0; i < 5; i++) {
    const w = (width - .27) / 5;
    const nx = x - 2 * w + i * w;
    const ny = y + (i % 2 ? .10 : -.09);
    const color = ["#f4e5bd", theme.detail, "#d59574", "#dfb56e", "#f6e6bd"][i];
    g.box(nx, ny, z + .084, w * .73, .36, .019, color);
    for (let line = 0; line < 2; line++) g.box(nx, ny + .06 - line * .095, z + .096, w * .53, .019, .008, shade(color, .69));
  }
}

function roomDecor(g, x, z, back, y, type, theme) {
  if (type === "youtube") {
    g.box(x + .13, .432, back + .15, .15, .77, .19, finishes.frame, .024);
    dashboard(g, x + .13, y, back + .13, theme);
    g.solid(x - 1.69, .43, back + .49, .80, .78, .66, "#50494d", .055);
    for (let i = 0; i < 3; i++) {
      g.box(x - 1.69, .24 + i * .23, back + .835, .62, .14, .032, "#71646a", .012);
      g.box(x - 1.88, .24 + i * .23, back + .858, .07, .034, .02, i === 1 ? "#db9e66" : theme.detail);
    }
  } else if (type === "data" || type === "research") {
    bookcase(g, x - 1.65, back + .48, true, theme);
    bookcase(g, x + .52, back + .43, true, theme);
    g.solid(x + 1.88, .27, z + 1.57, .74, .46, .68, "#ae916f", .048);
    for (let i = 0; i < 2; i++) g.box(x + 1.88, .13 + i * .22, z + 1.927, .20, .053, .047, "#584839", .018);
  } else {
    bookcase(g, x - 1.72, back + .45, false, theme);
    g.box(x + .34, .344, back + .25, .135, .59, .25, finishes.frame, .024);
    notes(g, x + .34, y - .10, back + .16, theme, 1.38);
    if (type === "social") {
      const lightX = x + 2.05;
      const lightZ = z + .86;
      g.solid(lightX, .13, lightZ, .49, .12, .47, "#5e4944", .05);
      g.box(lightX, .75, lightZ, .07, 1.23, .07, "#634a47", .024);
      outlineRing(g, lightX, 1.47, lightZ, .28, .29, .060, "#f5d898");
      g.box(lightX, 1.46, lightZ - .015, .16, .29, .081, "#61505c", .03);
    }
  }
}

function outlineRing(g, x, y, z, rx, ry, band, hex) {
  const point = (i, inset) => {
    const angle = i * Math.PI / 8;
    return [x + (rx - inset) * Math.cos(angle), y + (ry - inset) * Math.sin(angle), z];
  };
  for (let i = 0; i < 16; i++) g.flat([point(i, 0), point(i + 1, 0), point(i + 1, band), point(i, band)], hex);
}

function planks(g, x, z, width, depth, wood) {
  g.box(x, -.014, z, width, .105, depth, shade(wood, .92), .02);
  const rows = Math.ceil(depth / .37);
  for (let row = 0; row < rows; row++) {
    const seam = (row % 3 - 1) * width * .14;
    const line = z - depth / 2 + (row + .5) * depth / rows;
    for (const [left, right] of [[-width / 2, seam], [seam, width / 2]]) {
      const tone = shade(wood, 1 + ((row * 7 + (left < -width / 3 ? 3 : 0)) % 11 - 5) * .009);
      g.box(x + (left + right) / 2, .033, line, right - left - .012, .017, depth / rows - .014, tone);
    }
  }
}

function partition(g, x, z, width, height, depth, color = finishes.wall) {
  g.solid(x, height / 2, z, width, height, depth, color, .046, true, width > depth ? brickAlongX : brickAlongZ);
  g.box(x, height + .012, z, width + .032, .064, depth + .038, finishes.frame, .021);
}

function rug(g, x, z, width, depth, color, border) {
  g.box(x, .060, z, width, .031, depth, border, .035);
  g.box(x, .078, z, width - .12, .013, depth - .12, color, .013);
}

function room(g, x, z, type) {
  const theme = themes[type];
  const rear = z - roomDepth / 2 + .045;
  g.sphere(x + .16, .043, z + .07, 1.78, .008, 1.08, "#b8ad98", 22, 4);
  g.box(x + .32, .051, z + .95, 1.87, .015, .66, mix(theme.rug, finishes.stone, .40), .007);
  roomDecor(g, x, z, rear, 1.05, type, theme);
  plant(g, x + 1.77, rear + .44, .98, "#e4d1a8", "#527345");
  plant(g, x - .74, z + .54, .34, "#c08967", "#637d50", 1.03);
}

function trim(g, x, z, edge, width = roomWidth, depth = roomDepth) {
  g.box(x, .040, z + depth / 2 - .02, width - .06, .045, .056, edge, .015);
  g.box(x + width / 2 - .02, .040, z, .056, .045, depth, edge, .015);
}

function directorRoom(g, x, z) {
  const theme = themes.director;
  const { width, depth } = directorSize;
  const back = z - depth / 2 + .09;
  planks(g, x, z, width, depth, "#d9bd91");
  partition(g, x, back, width, 1.97, .20, finishes.clay);
  partition(g, x - width / 2 + .07, z - 1.24, .15, .82, 2.85);
  rug(g, x + .17, z + .10, 3.83, 3.62, "#7e947b", "#4b6655");
  notes(g, x + .52, 1.33, back + .13, theme, 2.16);
  bookcase(g, x - 1.45, back + .48, true, theme);
  plant(g, x + 1.80, back + .48, 1.37, "#af805e", "#628052");
  plant(g, x - 1.84, z + 1.82, 1.18, "#c2ae91", "#687f50");
  g.solid(x - 1.52, .39, z - .17, .75, .63, 1.20, "#647251", .09);
  g.box(x - 1.78, .64, z - .17, .22, .55, 1.20, "#7d895e", .076);
  g.box(x - 1.44, .61, z - .22, .52, .15, 1.0, "#939f75", .06);
}

function chair(g, x, z, direction, color, sideways = false) {
  g.solid(x, .48, z, .56, .15, .55, color, .052);
  if (sideways) g.box(x + direction * .22, .73, z, .14, .54, .55, color, .057);
  else g.box(x, .73, z + direction * .22, .55, .54, .14, color, .057);
  for (const dx of [-.19, .19]) {
    for (const dz of [-.19, .19]) g.box(x + dx, .25, z + dz, .071, .43, .071, finishes.frame);
  }
}

function mug(g, x, y, z, color) {
  g.box(x, y + .071, z, .146, .142, .140, color, .035);
  g.box(x + .091, y + .079, z, .057, .067, .050, color, .014);
  g.box(x, y + .145, z, .106, .012, .098, "#594137", .009);
}

function glassWall(g, glass, x, z, width, depth) {
  const horizontal = width > depth;
  const length = horizontal ? width : depth;
  const mullions = Math.ceil(length / 1.50);
  const frame = finishes.frame;
  g.solid(x, .083, z, width, .14, depth, frame, .014, true);
  g.box(x, 2.29, z, width, .087, depth, frame, .012);
  g.box(x, .99, z, width, .033, depth, frame);
  for (let post = 0; post <= mullions; post++) {
    const offset = length * (post / mullions - .5);
    g.box(x + (horizontal ? offset : 0), 1.22, z + (horizontal ? 0 : offset), .066, 2.16, .066, frame);
  }
  const corners = horizontal
    ? [[x - width / 2, .13, z], [x + width / 2, .13, z], [x + width / 2, 2.25, z], [x - width / 2, 2.25, z]]
    : [[x, .13, z - depth / 2], [x, .13, z + depth / 2], [x, 2.25, z + depth / 2], [x, 2.25, z - depth / 2]];
  glass.face(corners.map(point => [point, horizontal ? [0, 0, 1] : [1, 0, 0]]), rgb("#83a6a1"));
}

function meetingRoom(g, glass, x, z, hasAnalyst) {
  const { width, depth } = meetingArea;
  const rear = z - depth / 2 + .08;
  const front = z + depth / 2 - .09;
  const doorway = 1.67;
  const flankWidth = (width - doorway) / 2 - .03;
  planks(g, x, z, width, depth, "#d8bb92");
  partition(g, x, rear, width, 2.28, .20, finishes.clay);
  glassWall(g, glass, x + width / 2 - .05, z, .086, depth - .17);
  glassWall(g, glass, x - width / 2 + .06, z, .086, depth - .17);
  for (const side of [-1, 1]) glassWall(g, glass, x + side * (doorway + flankWidth) / 2, front, flankWidth, .086);
  g.box(x, 2.29, front, width - .02, .082, .092, finishes.frame, .012);
  g.box(x, .046, front, doorway, .04, .19, "#a78b67", .022);
  rug(g, x, z + .07, 4.34, 3.80, "#859984", "#506857");
  dashboard(g, x, 1.52, rear + .23, { wall: "#668273" });
  const { x: tableX, z: tableZ } = meetingTable;
  g.solid(tableX, .79, tableZ, 3.51, .13, 1.16, finishes.oak, .17);
  g.box(tableX, .872, tableZ, 3.54, .068, 1.19, "#e0c298", .15);
  for (const side of [-1, 1]) {
    g.box(tableX + side * .77, .41, tableZ, .14, .69, .76, finishes.frame, .025);
    for (const dx of seatOffsets) chair(g, tableX + dx, tableZ + side * .99, side, "#456450");
    mug(g, tableX + side * .80, .910, tableZ + side * .23, side > 0 ? "#d9ad74" : "#e3d0ac");
  }
  g.box(tableX - .34, .928, tableZ - .11, .37, .035, .27, "#8c9e90", .016);
  plant(g, tableX + .11, tableZ, .33, "#b07857", "#5d804e", .90);
  plant(g, x - 2.06, rear + .56, 1.26, "#b48964", "#688452");
  plant(g, x + 2.04, front - .52, 1.05, "#c9b78e", "#6d8959");
  if (hasAnalyst) {
    chair(g, analystSeat.x, analystSeat.z, 1, "#53766a", true);
    g.box(tableX + 1.57, .93, tableZ, .27, .038, .47, "#ddd3b7", .016);
    g.box(tableX + 1.43, 1.08, tableZ, .064, .29, .47, "#455851", .026);
    g.box(tableX + 1.47, 1.08, tableZ, .012, .23, .39, "#81a18f", .014);
  }
}

function coffeeCorner(g, neon, x, z) {
  const back = z - 2.68;
  const counter = x - .91;
  const wood = "#a77f57";
  const top = "#edcf9e";
  planks(g, x, z, 4.75, 5.55, "#d3bc98");
  partition(g, x, back, 4.75, 2.29, .19);
  partition(g, x + 2.30, back + 1.16, .15, .83, 2.42);
  g.box(counter, 1.29, back + .105, 2.52, .69, .065, "#eccda2", .021);
  for (let tile = -4; tile <= 4; tile++) {
    for (const y of [1.16, 1.43]) {
      g.box(counter + tile * .271, y, back + .146, .255, .251, .025, "#f1dfbc", .015);
    }
  }
  g.solid(counter, .49, back + .54, 2.51, .88, .79, wood, .072);
  g.box(counter, .934, back + .54, 2.60, .11, .88, top, .050);
  for (const dx of [-.83, 0, .83]) {
    const doorX = counter + dx;
    g.box(doorX, .50, back + .957, .766, .68, .072, "#b99065", .054);
    g.box(doorX, .70, back + 1.002, .19, .041, .039, finishes.frame, .014);
    g.box(doorX, 1.98, back + .30, .79, .54, .43, wood, .061);
    g.box(doorX, 1.98, back + .533, .70, .45, .045, "#bc946a", .033);
    g.box(doorX, 1.84, back + .565, .145, .036, .053, finishes.frame, .012);
  }
  g.box(counter, 1.697, back + .37, 2.39, .033, .11, "#ffe5a4", .014);
  const machineZ = back + .57;
  const machineX = counter + .63;
  g.box(machineX, 1.238, machineZ, .75, .49, .59, finishes.frame, .086);
  g.box(machineX, 1.249, machineZ + .307, .63, .37, .037, "#a5a499", .018);
  g.box(machineX, 1.127, machineZ + .334, .47, .16, .042, "#3f423b", .016);
  g.box(machineX + .17, 1.36, machineZ + .338, .099, .050, .039, "#edb66b", .020);
  mug(g, machineX - .04, .989, machineZ + .216, "#efe1bf");
  mug(g, counter - .49, .989, machineZ + .20, "#738b68");
  mug(g, counter - .79, .989, machineZ + .20, "#b0815d");
  plant(g, counter - 1.14, machineZ - .06, .40, "#ede0c1", "#567b54", .945);

  const signX = x + 1.37;
  const signY = 1.88;
  const signZ = back + .172;
  const { width, height } = neonSize;
  neon.decal([[signX - width / 2, signY - height / 2, signZ],
    [signX + width / 2, signY - height / 2, signZ],
    [signX + width / 2, signY + height / 2, signZ],
    [signX - width / 2, signY + height / 2, signZ]]);

  const bistroX = x + 1.36;
  const bistroZ = z - 1.03;
  g.solid(bistroX, .44, bistroZ, .48, .70, .46, finishes.frame, .090);
  g.sphere(bistroX, .804, bistroZ, .52, .075, .52, top, 18, 7);
  chair(g, bistroX + .075, bistroZ + .81, 1, finishes.green);
  chair(g, bistroX + .075, bistroZ - .83, -1, finishes.green);
  mug(g, bistroX - .21, .875, bistroZ + .045, "#bc8767");
  mug(g, bistroX + .19, .875, bistroZ - .12, "#e9ddbe");
  g.box(bistroX, 2.726, bistroZ, .045, 1.14, .045, finishes.frame, .015);
  g.sphere(bistroX, 2.17, bistroZ, .32, .17, .32, finishes.frame, 14, 6);
  g.sphere(bistroX, 2.096, bistroZ, .255, .046, .255, "#ffe4a6", 14, 5);

  plant(g, x + 2.0, z - 2.08, 1.1, "#b6a98d", "#52794d");
}

// Geceleyin parlayan ışık kaynakları: sehpadaki tek lamba, bistro lambası ve tezgâh şeridi (dünya koordinatı).
const loungeLamps = (x, z) => [[x - .16, .80, z + .84]];
const coffeeLamps = (x, z) => [[x + 1.36, 2.15, z - 1.03], [x - .91, 1.697, z - 2.31]];

function lounge(g, x, z) {
  const top = "#dcb988";
  const sofaX = x - .06;
  const sofaZ = z - .46;
  rug(g, x - .02, z + .19, 3.77, 3.03, "#aca18b", "#8a8772");
  g.solid(sofaX, .38, sofaZ, 2.32, .56, .91, "#354f3e", .22);
  g.box(sofaX, .775, sofaZ - .30, 2.17, .58, .33, "#486b55", .150);
  for (const side of [-1, 1]) {
    g.box(sofaX + side * .97, .62, sofaZ + .014, .31, .26, .77, "#456450", .118);
    g.box(sofaX + side * .403, .643, sofaZ + .02, .76, .21, .60, "#64816a", .094);
    g.box(sofaX + side * .405, .805, sofaZ - .158, .72, .40, .20, "#587960", .087);
  }
  const tableZ = z + .96;
  g.solid(sofaX, .256, tableZ, .55, .40, .53, finishes.oak, .115);
  g.sphere(sofaX, .451, tableZ, .57, .080, .50, top, 18, 7);
  mug(g, sofaX + .20, .527, tableZ - .02, "#d19771");
  g.box(sofaX + .02, .543, tableZ + .13, .29, .039, .21, "#628269", .026);
  // Tek lamba: pirinç taban, ince gövde ve silindirik krem abajur.
  const lamp = loungeLamps(x, z)[0];
  g.sphere(lamp[0], .500, lamp[2], .15, .050, .15, "#b8903f", 14, 5);
  g.box(lamp[0], .600, lamp[2], .020, .21, .020, "#b8903f", .008);
  g.box(lamp[0], .705, lamp[2], .225, .015, .225, "#b8903f", .07);
  g.box(lamp[0], lamp[1], lamp[2], .205, .165, .205, "#fbeac2", .075);
  g.box(lamp[0], .895, lamp[2], .225, .015, .225, "#b8903f", .07);
  plant(g, x + 1.53, z - .88, 1.50, "#dcd0b4", "#52794d");
  g.solid(x + 1.69, .30, z + .62, .59, .52, .53, "#b99269", .065);
  g.box(x + 1.69, .587, z + .62, .65, .082, .58, top, .03);
  plant(g, x + 1.70, z + .61, .60, "#dcd0b4", "#52794d", .63);
  planter(g, x, z + 2.61, 3.39, .59, 9);
}

function coffeeBoard(g) {
  const start = g.data.length;
  const { width, height, y } = boardSurface;
  g.box(0, y, .039, width + .15, height + .15, .104, "#503934", .058);
  g.box(0, y, .100, width, height, .056, "#ae8157", .025);
  placeGeometry(g, start, ideaBoard.x, ideaBoard.z, 0, 1);
}

function notePosition(index) {
  return { x: -.897 + (index % 4) * .598, y: 1.91 - Math.floor(index / 4) * .555 + (index % 2 ? .020 : -.014) };
}

function boardNotes(g, slots) {
  const start = g.data.length;
  for (let i = 0; i < Math.max(slots, 2); i++) {
    const { x, y } = notePosition(i);
    g.box(x, y, noteSize.base, noteSize.width, noteSize.height, noteSize.depth, i < slots ? ideaColors[i % ideaColors.length] : "#dec69c", .016);
    g.sphere(x + .037, y + .176, .169, .030, .032, .025, i % 2 ? "#416453" : "#984d43", 9, 6);
  }
  placeGeometry(g, start, ideaBoard.x, ideaBoard.z, 0, 1);
}

function entryGarden(g, x, z) {
  rug(g, x + .48, z, 2.84, 2.17, "#b1ae96", "#9a987f");
  g.solid(x + 1.15, .35, z - .16, .65, .62, 1.55, "#aa835c", .075);
  g.box(x + 1.15, .683, z - .16, .73, .100, 1.61, "#d9b98a", .049);
  plant(g, x + 1.14, z + .08, .50, "#ddd0b4", "#5e784a", .72);
  g.box(x + 1.12, .756, z - .54, .34, .04, .25, finishes.green, .016);
  plant(g, x - .12, z - .48, 1.62, "#d9c5a1", "#4e714b");
  plant(g, x + .42, z + .76, 1.08, "#b99469", "#678053");
}

function corridorInlay(g, front, rows) {
  const start = meetingArea.z + meetingArea.depth / 2 + .57;
  const end = front - 1.35;
  const center = (start + end) / 2;
  const length = end - start;
  for (const side of [-1, 1]) {
    const x = side * columnSpacing / 2;
    g.box(x, .028, center, .72, .008, length, "#c9cfbc", .004);
    for (const edge of [-1, 1]) g.box(x + edge * .35, .033, center, .025, .004, length, "#a8b19a", .002);
  }
  for (let row = 0; row < rows; row++) {
    const z = firstRow + (row + .5) * rowSpacing;
    if (z + .2 >= end) break;
    g.box(0, .031, z, columnSpacing - .64, .009, .34, "#c9cfbc", .004);
  }
}

function planter(g, x, z, width, depth, count) {
  g.solid(x, .23, z, width, .37, depth, "#ddd0b6", .081);
  g.box(x, .417, z, width - .13, .026, depth - .11, "#665945", .009);
  for (let i = 0; i < count; i++) {
    const bias = (i + .5) / count - .5;
    const height = .39 + (i * 7 % 5) * .11;
    const plantX = x + bias * (width - .15);
    g.sphere(plantX, .515, z + (i % 2 ? .10 : -.08), .215, .145, .19,
      i % 3 ? "#567347" : "#738854", 10, 5);
    foliage(g, plantX, .49, z + (i % 2 - .5) * depth * .21,
      height, Math.min(.43, .34 * width / count + .24), i % 2 ? "#627b50" : "#78925d", i * 1.71);
  }
}

function officeOutline(half, back, front) {
  return [[-half + .62, back], [half - .96, back], [half, back + .96], [half, front - 1.95],
    [half - 1.95, front], [-half + 1.31, front], [-half, front - 1.31], [-half, back + .62]];
}

function bevelSlab(g, outline, base, top, bevel, hex) {
  const color = rgb(hex);
  const normals = outline.map(([x, z], i) => {
    const [nextX, nextZ] = outline[(i + 1) % outline.length];
    return normalize([nextZ - z, 0, x - nextX]);
  });
  const up = [0, 1, 0];
  const inset = outline.map(([x, z], i) => {
    const a = normals[(i + outline.length - 1) % outline.length];
    const b = normals[i];
    const amount = bevel / (1 + a[0] * b[0] + a[2] * b[2]);
    return [x - (a[0] + b[0]) * amount, z - (a[2] + b[2]) * amount];
  });
  const vertex = (point, y, normal) => [[point[0], y, point[1]], normal];
  for (const [i, point] of outline.entries()) {
    const j = (i + 1) % outline.length;
    const normal = normals[i];
    const lowerA = vertex(point, top - bevel, normal);
    const lowerB = vertex(outline[j], top - bevel, normal);
    const upperA = vertex(inset[i], top, up);
    const upperB = vertex(inset[j], top, up);
    g.face([vertex(point, base, normal), vertex(outline[j], base, normal), lowerB, lowerA], color);
    g.face([lowerA, lowerB, upperB, upperA], color);
    g.face([vertex(inset[0], top, up), upperA, upperB, upperB], color);
    const down = [0, -1, 0];
    const bottomB = vertex(outline[j], base, down);
    g.face([vertex(outline[0], base, down), vertex(point, base, down), bottomB, bottomB], color);
  }
}

function placeGeometry(g, start, x, z, cos, sin) {
  for (let i = start; i < g.data.length; i += vertexSize) {
    const [u, , v, nx, , nz] = g.data.slice(i, i + 6);
    g.data[i] = x + u * cos - v * sin;
    g.data[i + 2] = z + u * sin + v * cos;
    g.data[i + 3] = nx * cos - nz * sin;
    g.data[i + 5] = nx * sin + nz * cos;
  }
}

function edgePanel(g, a, b, low, high, thickness, color, bevel, brick = false) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const cos = dx / length;
  const sin = dz / length;
  const x = (a[0] + b[0]) / 2 + sin * thickness / 2;
  const z = (a[1] + b[1]) / 2 - cos * thickness / 2;
  const start = g.data.length;
  const brickAngle = brick ? Math.atan2(dz, dx) + 2 * Math.PI : 0;
  g.box(0, (low + high) / 2, 0, length + .035, high - low, thickness, color, bevel, brickAngle);
  placeGeometry(g, start, x, z, cos, sin);
}

function outlineSpan(outline, axis, value) {
  const spans = [];
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length];
    if ((a[axis] > value) === (b[axis] > value)) continue;
    const t = (value - a[axis]) / (b[axis] - a[axis]);
    spans.push(a[1 - axis] + t * (b[1 - axis] - a[1 - axis]));
  }
  return [Math.min(...spans), Math.max(...spans)];
}

function officePlatform(g, half, back, front, outline) {
  bevelSlab(g, officeOutline(half + .36, back - .32, front + .35), -.43, -.16, .105, finishes.frame);
  bevelSlab(g, officeOutline(half + .16, back - .13, front + .15), -.18, -.085, .049, "#4e4b40");
  bevelSlab(g, outline, -.10, .020, .052, finishes.stone);
  const tiles = Math.ceil((front - back) / 1.83);
  for (let row = 1; row < tiles; row++) {
    const z = back + row * (front - back) / tiles;
    const [left, right] = outlineSpan(outline, 1, z);
    g.box((left + right) / 2, .022, z, right - left - .20, .006, .014, "#c0b6a5");
  }
  for (let col = -4; col <= 4; col++) {
    const x = (col + .5) * half / 5;
    const [start, end] = outlineSpan(outline, 0, x);
    g.box(x, .022, (start + end) / 2, .014, .006, end - start - .19, "#c0b6a5");
  }
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length];
    const height = [0, 1, 7].includes(i) ? 2.46 : [3, 5].includes(i) ? .98 : .69;
    const runs = i === 4 ? [[a, [1.16, front]], [[-1.16, front], b]] : [[a, b]];
    for (const [from, to] of runs) {
      edgePanel(g, from, to, .025, height, .19, i === 4 || i === 3 || i === 5 ? finishes.clay : finishes.wall, .061, true);
      edgePanel(g, from, to, height - .04, height + .027, .223, finishes.frame, .025);
    }
  }
  const boardBack = [half, ideaBoard.z - boardWall.width / 2];
  const boardFront = [half, ideaBoard.z + boardWall.width / 2];
  edgePanel(g, boardBack, boardFront, .694, boardWall.height, .19, finishes.wall, .036, true);
  edgePanel(g, boardBack, boardFront, boardWall.height - .015, boardWall.height + .056, .222, finishes.frame, .019);
  for (const side of [-1, 1]) {
    planter(g, side * 3.77, front - .40, 4.92, .63, 13);
    g.box(side * 1.16, .63, front - .13, .29, 1.26, .33, finishes.wall, .047, brickAlongX);
    g.box(side * 1.16, 1.271, front - .13, .35, .085, .39, finishes.frame, .03);
    g.box(side * 1.00, 1.10, front - .11, .084, 2.18, .14, finishes.frame, .028);
  }
  g.box(0, 2.20, front - .11, 2.08, .080, .14, finishes.frame, .025);
  rug(g, 0, front - .53, 1.63, .81, "#44483d", "#242923");
}

function interiorShell(g, outline, back, front) {
  const ceiling = 3.35;
  bevelSlab(g, outline, ceiling - .055, ceiling + .055, .031, "#f4e8d1");
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length];
    if (i === 2) {
      const boardBack = [a[0], ideaBoard.z - boardWall.width / 2];
      const boardFront = [a[0], ideaBoard.z + boardWall.width / 2];
      edgePanel(g, a, boardBack, .69, ceiling, .16, finishes.wall, .013, true);
      edgePanel(g, boardBack, boardFront, boardWall.height, ceiling, .16, finishes.wall, .013, true);
      edgePanel(g, boardFront, b, .69, ceiling, .16, finishes.wall, .013, true);
      continue;
    }
    const runs = i === 4 ? [[a, [1.16, front]], [[-1.16, front], b], [[1.16, front], [-1.16, front]]] : [[a, b]];
    for (const [from, to] of runs) {
      const low = i === 4 && from[0] === 1.16 ? 2.23 : [0, 1, 7].includes(i) ? 2.46 : [3, 5].includes(i) ? .98 : .69;
      edgePanel(g, from, to, low, ceiling, .16, finishes.wall, .013, true);
    }
  }
  for (let z = back + 1.3; z < front; z += rowSpacing) {
    for (const x of [-columnSpacing, 0, columnSpacing]) {
      g.box(x, ceiling - .085, z, 2.13, .075, .38, "#63584a", .019);
      g.box(x, ceiling - .132, z, 1.98, .032, .32, "#fff0c8", .015);
    }
  }
}

function idlePhase(id) {
  let value = 2166136261;
  for (const character of id) value = Math.imul(value ^ character.codePointAt(0), 16777619);
  return (value >>> 0) % 1000 / 1000;
}

function robot(g, x, z, agent, working, phase, atMeeting) {
  const color = agent.color;
  const dark = mix(color, "#47322e", .57);
  const bright = shade(color, 1.14);
  const eye = "#3f3632";
  const screen = mix(color, "#fff2d2", .81);
  const isRound = agent.style === "round";
  const isVisor = agent.style === "visor";
  const isEars = agent.style === "ears";

  if (!atMeeting) {
    g.sphere(x + .12, .125, z, .69, .014, .53, "#806b58", 14, 4);
    g.box(x, .19, z - .16, .67, .12, .64, "#655153", .055);
    g.box(x, .36, z - .16, .15, .32, .16, "#746063", .055);
    g.box(x, .60, z - .08, .96, .19, .73, "#6e6272", .09);
    g.box(x, .94, z - .36, .96, .66, .18, "#766b7d", .085);
  }

  for (const side of [-1, 1]) {
    const legX = x + side * .23;
    g.box(legX, .59, z + .26, .26, .23, .46, color, .085);
    g.box(legX, .41, z + .43, .203, .32, .20, dark, .065);
    if (!working && side === 1) g.motion = motions.idleFoot + phase;
    g.box(legX, .225, z + .48, .31, .17, .39, color, .071);
    g.box(legX, .155, z + .48, .32, .075, .40, dark, .038);
    g.motion = 0;
    if (!atMeeting) g.box(x + side * .49, .76, z + .02, .11, .11, .43, "#8f8290", .045);
  }
  g.box(x, .91, z, .87, .60, .54, color, .16);
  g.box(x, .93, z + .277, .48, .26, .045, agent.director ? "#925b55" : dark, .023);
  g.box(x - .09, .93, z + .308, .17, .057, .022, "#494849", .008);
  g.box(x - .095, .93, z + .323, .075, .032, .014, working ? "#ffe2a1" : "#ada891", .006);
  g.sphere(x + .14, .93, z + .315, .037, .037, .02, "#f0b178");
  for (const side of [-1, 1]) {
    const shoulder = [x + side * .43, 1.03, z + .022];
    const elbow = [x + side * .48, working ? 1.085 : .85, z + .20];
    const hand = [x + side * (working ? .19 : .46), working ? 1.14 : .827, z + (working ? .53 : .245)];
    g.sphere(...shoulder, .124, .138, .127, dark);
    g.arm(shoulder, elbow, .088, color);
    g.sphere(...elbow, .092, .087, .085, dark, 8, 5);
    if (working) g.arm(elbow, hand, .071, color);
    g.motion = working ? side : side === -1 ? motions.idleHand + phase : 0;
    g.box(...hand, .155, .103, .134, bright, .047);
    g.motion = 0;
  }
  const lift = working ? .30 : .23;
  const directorMotion = agent.director ? motions.directorHead : 0;
  const headMotion = directorMotion + (working ? motions.head : motions.idleHead + phase);
  g.motion = headMotion;
  const headZ = z + (working ? .05 : -.035);
  if (!working || agent.director) g.pivot = [x, headZ];
  const headWidth = isVisor ? 1.28 : isRound ? 1.15 : 1.18;
  g.box(x, 1.27 + lift, headZ - .03, headWidth + .062, .88, .74, dark, isRound ? .33 : .18);
  g.box(x, 1.27 + lift, headZ + .005, headWidth, .82, .72, color, isRound ? .33 : .18);
  g.box(x, 1.27 + lift, headZ + .367, isVisor ? 1.06 : .89, .55, .099, dark, .048);
  g.box(x, 1.27 + lift, headZ + .424, isVisor ? .99 : .81, .47, .033, screen, .016);
  for (const side of [-1, 1]) {
    const wink = agent.face === "wink" && side === 1;
    const sleepy = agent.face === "sleepy";
    if (!working) g.motion = directorMotion + motions.idleEye + phase;
    g.box(x + side * .177, 1.325 + lift, headZ + .449, wink || sleepy ? .109 : .076, wink || sleepy ? .032 : working ? .113 : .067, .028, eye, .013);
    g.motion = headMotion;
    if (working && !wink && !sleepy) g.sphere(x + side * .177 - .011, 1.348 + lift, headZ + .47, .014, .017, .008, "#fff6e0");
    g.sphere(x + side * .287, 1.238 + lift, headZ + .448, .062, .028, .011, "#dc9b8d");
  }
  if (agent.director) {
    for (const side of [-1, 1]) {
      outlineRing(g, x + side * .174, 1.325 + lift, headZ + .479, .132, .119, .027, "#644539");
    }
    g.box(x, 1.326 + lift, headZ + .476, .092, .026, .020, "#644539", .009);
  }
  if (agent.face === "happy") {
    g.sphere(x, 1.216 + lift, headZ + .451, .091, .050, .012, eye);
    g.sphere(x, 1.192 + lift, headZ + .462, .048, .017, .006, "#df9686");
  } else {
    for (let i = -3; i <= 3; i++) {
      g.sphere(x + i * .025, 1.197 + i * i * .0026 + lift, headZ + .45, .020, .018, .013, eye, 6, 4);
    }
  }
  if (isEars || isVisor) {
    for (const side of [-1, 1]) {
      g.box(x + side * (headWidth / 2 + .045), 1.31 + lift, headZ + .03, .20, .32, .34, dark, .075);
      g.box(x + side * (headWidth / 2 + .095), 1.31 + lift, headZ + .03, .15, .25, .28, bright, .07);
    }
  }
  if (isEars) {
    g.box(x, 1.72 + lift, headZ, .45, .13, .34, bright, .059);
  } else {
    const ax = x + (isRound ? 0 : -.27);
    g.box(ax, 1.73 + lift, headZ, .067, .24, .067, dark, .032);
    g.sphere(ax, 1.88 + lift, headZ, .109, .10, .11, working ? "#ffd28c" : "#f0b178");
  }
  g.motion = 0;
  g.pivot = [0, 0];
}

const vertexSource = `#version 300 es
in vec3 position;
in vec3 normal;
in vec3 color;
in float motion;
in vec2 pivot;
in float brickAngle;
uniform vec3 right;
uniform vec3 up;
uniform vec3 front;
uniform vec2 scale;
uniform vec2 center;
uniform float time;
uniform vec3 directorAim;
uniform bool perspective;
uniform vec3 eye;
out vec3 tint;
out vec3 worldPosition;
out vec3 worldNormal;
out vec2 decalUv;
flat out float masonry;
flat out float emit;
out float brickAcross;
vec2 turn(vec2 v, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
void main() {
  vec3 p = position;
  vec3 n = normal;
  float pose = time < 0. ? 0. : motion;
  bool directorHead = pose >= ${motions.directorHead}.0;
  if (directorHead) pose -= ${motions.directorHead}.0;
  vec2 headTurn = vec2(0.);
  if (abs(pose) == 1.) {
    float keyTap = pow(max(0., sin(13. * time + pose * 1.57)), 2.);
    p.y += .034 - .064 * keyTap;
    p.z += .022 * sin(6.5 * time + pose);
  } else if (pose == ${motions.head}.0) {
    p.y -= .018 * (.5 + .5 * sin(3.4 * time));
    p.z += .025 * sin(3.4 * time);
  } else if (pose == ${motions.display}.0) {
    p.x += .13 * sin(4.2 * time);
  } else if (pose >= ${motions.idleHead}.0) {
    float phase = fract(pose);
    float beat = mod(time + phase * ${idle.cycle}, ${idle.cycle});
    if (beat < ${idle.duration}) {
      float kind = floor(pose);
      if (kind == ${motions.idleFoot}.0) {
        float tapping = smoothstep(1.14, 1.41, beat) * (1. - smoothstep(2.27, 2.56, beat));
        p.y += .083 * tapping * pow(sin(10. * (beat - 1.2)), 2.);
      } else if (kind == ${motions.idleHand}.0) {
        float adjust = smoothstep(2.12, 2.54, beat) * (1. - smoothstep(2.82, 3.28, beat));
        p.y += .047 * adjust;
        p.z -= .055 * adjust;
      } else {
        if (kind == ${motions.idleEye}.0) {
          float blink = smoothstep(.42, .56, beat) * (1. - smoothstep(.65, .78, beat));
          blink += smoothstep(2.56, 2.68, beat) * (1. - smoothstep(2.77, 2.91, beat));
          p.y = 1.555 + (p.y - 1.555) * (1. - .94 * blink);
        }
        float glance = smoothstep(.10, .64, beat) * (1. - smoothstep(1.08, 1.83, beat));
        float back = smoothstep(1.69, 2.21, beat) * (1. - smoothstep(2.66, 3.38, beat));
        float direction = fract(phase * 11.) < .5 ? -1. : 1.;
        headTurn = vec2(direction * (.35 * glance - .24 * back), (.17 - direction * .05) * glance - .09 * back);
      }
    }
  }
  if (directorHead) headTurn = mix(headTurn, directorAim.xy, directorAim.z);
  if (headTurn != vec2(0.)) {
    vec3 joint = vec3(pivot.x, 1.46, pivot.y);
    p -= joint;
    p.yz = turn(p.yz, headTurn.y);
    p.xz = turn(p.xz, headTurn.x);
    p += joint;
    n.yz = turn(n.yz, headTurn.y);
    n.xz = turn(n.xz, headTurn.x);
  }
  if (perspective) {
    vec3 relative = p - eye;
    float depth = dot(relative, front);
    gl_Position = vec4(vec2(dot(relative, right), dot(relative, up)) * scale, depth * 1.001 - .11, depth);
  } else {
    gl_Position = vec4((vec2(dot(p, right), dot(p, up)) - center) * scale, -dot(p, front) * .01, 1.);
  }
  vec3 light = normalize(vec3(-.52, .87, .78));
  float key = max(dot(n, light), 0.);
  worldPosition = p;
  worldNormal = n;
  decalUv = pivot;
  masonry = brickAngle > .0 ? 1. : 0.;
  emit = abs(color.r - 1.) < .004 && abs(color.g - .984) < .006 && abs(color.b - .835) < .006 ? 1. : 0.;
  brickAcross = masonry > .5 ? dot(position.xz, vec2(cos(brickAngle), sin(brickAngle))) : 0.;
  tint = color * (.73 + key * .29) + vec3(.037, .029, .014) * key;
}`;
const fragmentSource = `#version 300 es
precision highp float;
in vec3 tint;
in vec3 worldPosition;
in vec3 worldNormal;
in vec2 decalUv;
flat in float masonry;
in float brickAcross;
uniform vec3 front;
uniform vec3 eye;
uniform bool perspective;
uniform bool decalPass;
uniform sampler2D decalMap;
uniform float polish;
uniform float opacity;
uniform float night;
uniform vec3 lamps[4];
uniform vec3 heads[24];
uniform int headCount;
flat in float emit;
out vec4 pixel;
vec3 brickColor(vec3 base) {
  vec2 size = vec2(.66, .245);
  vec2 grid = vec2(brickAcross, worldPosition.y) / size;
  grid.x += mod(floor(grid.y), 2.) * .5;
  vec2 local = (fract(grid) - .5) * size;
  vec2 edge = abs(local) - vec2(.301, .090);
  float corner = length(max(edge, 0.)) + min(max(edge.x, edge.y), 0.) - .017;
  float aa = max(fwidth(corner), .0035);
  float mask = 1. - smoothstep(-aa * .45, aa * .55, corner);
  float variation = fract(sin(dot(floor(grid), vec2(12.9898, 78.233))) * 43758.5453);
  float bevel = smoothstep(-.035, .0, corner);
  vec3 brick = base * (.86 + variation * .26 + bevel * (local.y > .0 ? .15 : -.14));
  vec3 mortar = mix(vec3(.27, .21, .17), base, .34);
  return mix(mortar, brick, mask);
}
void main() {
  if (decalPass) {
    pixel = texture(decalMap, decalUv);
    return;
  }
  if (emit > .5) {
    // Masa lambalarının küpü gündüz krem renk söner, karanlık modda parlar.
    float face = .80 + .20 * max(dot(worldNormal, normalize(vec3(.3, .9, .3))), 0.);
    pixel = vec4(mix(vec3(.93, .90, .78), vec3(1., .97, .80) * 1.35, smoothstep(.04, .5, night)) * face, opacity);
    return;
  }
  vec3 handShape = sin(worldPosition.zxy * vec3(8.1, 10.3, 7.6) + worldPosition.yzx * 5.4);
  vec3 surface = normalize(worldNormal + handShape * .058);
  vec3 sight = perspective ? normalize(eye - worldPosition) : front;
  vec3 light = normalize(vec3(-.52, .87, .78));
  float gloss = max(dot(surface, normalize(sight + light)), 0.);
  float reflection = (pow(gloss, 9.) * .055 + pow(gloss, 32.) * .20) * polish;
  float clay = .008 * sin(worldPosition.x * 13. + worldPosition.y * 11.) * sin(worldPosition.z * 14. - worldPosition.y * 9.);
  vec3 surfaceColor = tint;
  if (masonry > .5) {
    surfaceColor = mix(brickColor(tint), tint, smoothstep(.5, .95, abs(worldNormal.y)));
    reflection *= .38;
  }
  vec3 lit = surfaceColor;
  if (night > 0.) {
    // Gece: ortam ışığı azalır ama sahne okunur kalır, lambaların çevresi sıcak parlar.
    vec3 dusk = mix(vec3(1.), vec3(.52, .58, .76), night);
    vec3 glow = vec3(0.);
    vec3 bulb = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec3 toLamp = lamps[i] - worldPosition;
      float r = length(toLamp);
      float facing = max(dot(surface, toLamp / max(r, .001)), 0.) * .7 + .3;
      glow += vec3(1., .72, .42) * facing * 1.25 / (1. + r * r * 1.5);
      bulb += vec3(1., .88, .58) * (1. - smoothstep(.15, .27, r));
    }
    vec3 headGlow = vec3(0.);
    for (int i = 0; i < 24; i++) {
      if (i >= headCount) break;
      vec3 toHead = heads[i] - worldPosition;
      float r = length(toHead);
      float facing = max(dot(surface, toHead / max(r, .001)), 0.) * .6 + .4;
      headGlow += vec3(1., .93, .76) * facing * 1.1 / (1. + r * r * 2.2);
      bulb += vec3(1., .90, .62) * .55 * (1. - smoothstep(.10, .34, r));
    }
    lit = surfaceColor * dusk + surfaceColor * (glow * .9 + headGlow * .9) * night + bulb * night;
    reflection *= mix(1., .45, night);
  }
  pixel = vec4(lit + vec3(1., .94, .82) * reflection + clay, opacity);
}`;

function makeProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

function createNeonTexture(gl) {
  const art = document.createElement("canvas");
  art.width = 512;
  art.height = 256;
  const paint = art.getContext("2d");
  // Continuous strokes keep the sign in the style of bent neon tubing.
  const letters = {
    A: [30, "M0 41 Q9 40 18 16 Q24 3 26 11 Q26 28 24 38 Q24 45 30 41 M7 32 Q17 29 27 31"],
    l: [13, "M0 41 C8 34 17 10 12 11 C6 14 3 35 5 41 Q8 45 13 41"],
    y: [22, "M0 41 Q4 36 6 28 C3 40 4 47 10 43 Q16 40 18 28 C15 43 14 63 5 62 C-3 60 3 50 10 48 Q16 47 22 41"],
    o: [21, "M0 41 C4 28 13 24 16 30 C21 42 7 49 4 41 C2 35 7 28 12 29 Q14 37 21 41"],
    u: [21, "M0 41 Q4 37 7 28 C3 41 5 48 11 43 Q15 39 18 28 C15 39 14 47 21 41"],
    n: [22, "M0 41 Q4 37 7 28 L5 44 C12 30 20 25 18 34 Q14 47 22 41"],
    e: [17, "M0 41 C5 36 15 36 14 31 C12 24 4 32 4 39 C3 46 10 48 17 41"],
    d: [25, "M0 41 C3 31 10 25 16 30 C12 44 4 48 3 41 C1 36 8 28 16 30 C21 14 24 7 25 11 C26 15 16 37 17 42 Q18 47 25 41"],
    i: [11, "M0 41 Q4 36 7 29 C3 41 3 46 11 41 M9 21 l.25 .05"],
    s: [17, "M0 41 Q6 35 10 29 C6 35 17 37 13 42 Q9 48 4 43 Q10 46 17 41"],
    c: [17, "M0 41 C4 29 13 24 15 30 Q14 33 11 33 C10 28 4 34 4 40 Q4 49 17 41"],
    f: [16, "M0 41 C8 33 20 8 14 9 C8 11 5 35 5 43 C4 55 1 59 -2 55 C-7 47 8 44 16 41 M3 32 Q10 30 16 31"],
    " ": [11, ""],
  };
  const script = new Path2D();
  const scale = 2.12;
  for (const [line, y] of [["All you need", 22], ["is coffee", 123]]) {
    const width = [...line].reduce((sum, character) => sum + letters[character][0], 0);
    let x = (art.width - width * scale) / 2;
    for (const character of line) {
      const [advance, stroke] = letters[character];
      if (stroke) script.addPath(new Path2D(stroke), new DOMMatrix([scale, 0, 0, scale, x, y]));
      x += advance * scale;
    }
  }
  paint.lineCap = paint.lineJoin = "round";
  paint.shadowColor = "#42ff6c";
  paint.shadowBlur = 27;
  paint.strokeStyle = "#3eea59";
  paint.lineWidth = 12;
  paint.stroke(script);
  paint.shadowBlur = 8;
  paint.strokeStyle = "#b5ffa4";
  paint.lineWidth = 6.5;
  paint.stroke(script);
  paint.shadowBlur = 0;
  paint.strokeStyle = "#efffe3";
  paint.lineWidth = 2.8;
  paint.stroke(script);
  return createDecalTexture(gl, art);
}

function createDecalTexture(gl, art) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  updateDecalTexture(gl, texture, art);
  return texture;
}

function updateDecalTexture(gl, texture, art) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
}

function previewLines(paint, body, maxWidth) {
  const text = body.replace(/\s+/g, " ").trim();
  const lines = [""];
  for (const word of text.slice(0, 260).split(" ")) {
    const line = lines.at(-1);
    const next = line ? line + " " + word : word;
    if (!line || paint.measureText(next).width <= maxWidth) lines[lines.length - 1] = next;
    else if (lines.length < 4) lines.push(word);
    else break;
  }
  const clipped = lines.join(" ") !== text;
  return lines.map((line, index) => {
    if (paint.measureText(line).width <= maxWidth && !(clipped && index === lines.length - 1)) return line;
    const characters = [...line];
    while (paint.measureText(characters.join("") + "…").width > maxWidth) characters.pop();
    return characters.join("").trimEnd() + "…";
  });
}

function paintBoardIdeas(art, ideas) {
  const paint = art.getContext("2d");
  const sx = art.width / boardSurface.width;
  const sy = art.height / boardSurface.height;
  paint.clearRect(0, 0, art.width, art.height);
  paint.textBaseline = "top";
  paint.fillStyle = "#362820";
  paint.textAlign = "center";
  paint.font = "700 43px system-ui, sans-serif";
  paint.fillText("Fikir Panosu", art.width / 2, 12);
  paint.textAlign = "left";
  paint.fillStyle = "#392e25";
  paint.font = "650 28px system-ui, sans-serif";
  for (const [index, idea] of ideas.entries()) {
    const { x, y } = notePosition(index);
    const left = sx * (x + boardSurface.width / 2 - noteSize.width / 2 + .043);
    const top = sy * (boardSurface.y + boardSurface.height / 2 - y - noteSize.height / 2 + .113);
    for (const [line, text] of previewLines(paint, idea.body, sx * (noteSize.width - .086)).entries()) {
      paint.fillText(text, left, top + line * 28);
    }
  }
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createOffice(canvas, labels, onSelect, walkControls) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = makeProgram(gl);
  const vaos = Array.from({ length: 7 }, () => gl.createVertexArray());
  const buffers = vaos.map(vao => {
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, size, offset] of [["position", 3, 0], ["normal", 3, 3], ["color", 3, 6], ["motion", 1, 9], ["pivot", 2, 10], ["brickAngle", 1, 12]]) {
      const attribute = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, vertexSize * 4, offset * 4);
    }
    return buffer;
  });
  const uniform = Object.fromEntries(["right", "up", "front", "scale", "center", "time", "directorAim", "perspective", "eye", "opacity", "polish", "decalPass", "decalMap", "night", "lamps", "heads", "headCount"].map(name => [name, gl.getUniformLocation(program, name)]));
  gl.useProgram(program);
  const neonTexture = createNeonTexture(gl);
  const ideaArt = document.createElement("canvas");
  ideaArt.width = 1024;
  ideaArt.height = 536;
  const ideaTexture = createDecalTexture(gl, ideaArt);
  gl.uniform1i(uniform.decalMap, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);

  let yaw = defaultYaw;
  let pitch = defaultPitch;
  let zoom = 1;
  const boardWidth = officeWidth;
  const boardBack = -4.12;
  let boardDepth = 9;
  let boardCenterZ = 0;
  let points = [];
  const counts = vaos.map(() => 0);
  const areaLabels = sharedRooms.map(area => {
    const label = document.createElement(area.id ? "button" : "span");
    label.className = "area-label";
    label.textContent = area.name;
    if (area.id) {
      label.type = "button";
      label.setAttribute("aria-controls", area.pane);
      label.onclick = () => onSelect(area.id);
    }
    labels.append(label);
    return { ...area, label };
  });
  let drawQueued = false;
  let staticSignature;
  let robotSignature;
  let indicatorSignature;
  let ideaSignature = "";
  let working = false;
  let idlePhases = [];
  let timer;
  let projected = [];
  let projectedView;
  let floorAt;
  let focusId;
  let focusInset = [0, 0];
  let overviewProjection;
  let focusTransition;
  let drag;
  let mouse;
  let trackingTimer;
  let lastFrameTime;
  let walking = false;
  let furniture = [];
  let nightLevel = 0;
  let nightTarget = 0;
  let lampData = new Float32Array(12);
  let headData = new Float32Array(72);
  let headCount = 0;
  let lampSpot = null;
  const directorAim = [0, 0, 0];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const walker = createOfficeWalk(canvas, walkControls, requestDraw, onSelect, reducedMotion);

  function trackDirector(toPixel, width, height, viewCosine, time) {
    if (reducedMotion.matches) {
      directorAim.fill(0);
      return false;
    }
    const desired = [0, 0, 0];
    const director = points.find(point => point.lead);
    if (mouse && !drag && director) {
      const [x, y] = toPixel([director.x, 1.61, director.z]);
      const bounds = canvas.getBoundingClientRect();
      if (x >= 0 && x <= width && y >= 0 && y <= height &&
          mouse.x >= bounds.left && mouse.x < bounds.right && mouse.y >= bounds.top && mouse.y < bounds.bottom) {
        desired[0] = -.53 * viewCosine * clamp((mouse.x - bounds.left - x) / (width * .25), -1, 1);
        desired[1] = .24 * clamp((mouse.y - bounds.top - y) / (height * .24), -1, 1);
        desired[2] = 1;
      }
    }
    return settleDirector(desired, time);
  }

  function settleDirector(desired, time) {
    const step = 1 - Math.exp(-clamp(time - (lastFrameTime ?? time - .032), .012, .045) / .11);
    let settling = false;
    for (const [index, target] of desired.entries()) {
      const gap = target - directorAim[index];
      if (Math.abs(gap) > .003) {
        directorAim[index] += gap * step;
        settling = true;
      } else {
        directorAim[index] = target;
      }
    }
    return settling;
  }

  function settleNight(time) {
    const gap = nightTarget - nightLevel;
    if (reducedMotion.matches || Math.abs(gap) < .004) {
      nightLevel = nightTarget;
      return false;
    }
    nightLevel += gap * (1 - Math.exp(-clamp(time - (lastFrameTime ?? time - .032), .012, .06) / .22));
    return true;
  }

  function drawWorld(time) {
    lastFrameTime = time;
    gl.uniform3fv(uniform.directorAim, directorAim);
    gl.uniform1f(uniform.time, reducedMotion.matches ? -1 : time);
    gl.uniform1f(uniform.night, nightLevel);
    gl.uniform3fv(uniform.lamps, lampData);
    gl.uniform3fv(uniform.heads, headData);
    gl.uniform1i(uniform.headCount, headCount);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniform.opacity, 1);
    gl.uniform1i(uniform.decalPass, 0);
    for (const [i, count] of counts.entries()) {
      if (i === 4) break;
      if (i === 3 && !walking) continue;
      gl.uniform1f(uniform.polish, i === 1 ? .93 : .34);
      gl.bindVertexArray(vaos[i]);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(uniform.opacity, .18);
    gl.uniform1f(uniform.polish, .5);
    gl.bindVertexArray(vaos[4]);
    gl.drawArrays(gl.TRIANGLES, 0, counts[4]);
    gl.uniform1i(uniform.decalPass, 1);
    for (const [index, texture] of [[5, neonTexture], [6, ideaTexture]]) {
      if (!counts[index]) continue;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.bindVertexArray(vaos[index]);
      gl.drawArrays(gl.TRIANGLES, 0, counts[index]);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function scheduleFrame(time, interactive) {
    const delay = interactive ? 32 : reducedMotion.matches ? Infinity : working ? 65 : nextIdleFrame(time);
    if (Number.isFinite(delay)) timer = setTimeout(requestDraw, delay);
  }

  function render() {
    drawQueued = false;
    clearTimeout(timer);
    clearTimeout(trackingTimer);
    trackingTimer = undefined;
    if (document.hidden) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.round(w * ratio);
    const height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    const time = performance.now() / 1000;
    const walk = walking ? walker.frame(time) : null;
    if (walk) {
      gl.uniform1i(uniform.perspective, 1);
      gl.uniform3fv(uniform.eye, walk.eye);
      gl.uniform3fv(uniform.right, walk.right);
      gl.uniform3fv(uniform.up, walk.up);
      gl.uniform3fv(uniform.front, walk.front);
      gl.uniform2f(uniform.scale, 1.51 * h / w, 1.51);
      const lead = points.find(point => point.lead);
      const dx = walk.eye[0] - (lead?.x || 0);
      const dz = walk.eye[2] - (lead?.z || 0);
      const nearby = lead && dz > .2 && Math.hypot(dx, dz) < 4 && !reducedMotion.matches;
      const tracking = settleDirector(nearby ? [-clamp(Math.atan2(dx, dz), -.52, .52), .025, .87] : [0, 0, 0], time);
      positionWalkLabels(walk, w, h);
      const fading = settleNight(time);
      drawWorld(time);
      scheduleFrame(time, walk.moving || tracking || fading);
      return;
    }
    const portrait = w / h < .75;
    const viewYaw = yaw - (portrait ? 9 * radians : 0);
    const viewPitch = clamp(pitch + (portrait ? 10 * radians : 0), .24, 1.38);
    const sx = Math.sin(viewYaw);
    const cx = Math.cos(viewYaw);
    const sp = Math.sin(viewPitch);
    const cp = Math.cos(viewPitch);
    const right = [cx, 0, -sx];
    const up = [-sx * sp, cp, -cx * sp];
    const front = [sx * cp, sp, cx * cp];
    const target = points.find(point => point.id === focusId);
    const areaWidth = target?.resident ? meetingArea.width : target?.lead ? directorSize.width : target ? roomWidth : boardWidth;
    const areaDepth = target?.resident ? meetingArea.depth : target?.lead ? directorSize.depth : target ? roomDepth : boardDepth;
    const extent = Math.abs(sx) * areaWidth + Math.abs(cx) * areaDepth;
    const halfWidth = (Math.abs(cx) * areaWidth + Math.abs(sx) * areaDepth) / 2 + .24;
    const halfHeight = sp * extent / 2 + (target ? 1.12 : .92);
    let pixelScale = zoom * Math.min(w * (target ? .37 : .477) / halfWidth, h * .463 / halfHeight);
    const centerPoint = [target?.roomX ?? 0, target ? .86 : .74, target?.roomZ ?? boardCenterZ];
    let center = [dot(centerPoint, right), dot(centerPoint, up)];
    if (target) {
      center[0] += focusInset[0] / pixelScale;
      center[1] -= focusInset[1] / pixelScale;
    }
    if (focusTransition) {
      const progress = clamp((time - focusTransition.start) / .32, 0, 1);
      const blend = 1 - (1 - progress) ** 3;
      pixelScale = focusTransition.scale + (pixelScale - focusTransition.scale) * blend;
      center = center.map((value, i) => focusTransition.center[i] + (value - focusTransition.center[i]) * blend);
      if (progress === 1) focusTransition = undefined;
    }
    overviewProjection = { center, scale: pixelScale };
    floorAt = (px, py) => {
      const horizontal = center[0] + (px - w / 2) / pixelScale;
      const depth = -(center[1] - (py - h / 2) / pixelScale) / sp;
      return [cx * horizontal + sx * depth, -sx * horizontal + cx * depth];
    };
    gl.uniform1i(uniform.perspective, 0);
    gl.uniform3fv(uniform.right, right);
    gl.uniform3fv(uniform.up, up);
    gl.uniform3fv(uniform.front, front);
    gl.uniform2f(uniform.scale, 2 * pixelScale / w, 2 * pixelScale / h);
    gl.uniform2fv(uniform.center, center);
    const toPixel = p => [w / 2 + (dot(p, right) - center[0]) * pixelScale, h / 2 - (dot(p, up) - center[1]) * pixelScale];
    const tracking = trackDirector(toPixel, w, h, cx, time);
    const fading = settleNight(time);
    drawWorld(time);
    const view = [w, h, yaw, pitch, pixelScale, ...center].join("/");
    if (projectedView !== view) {
      positionLabels(toPixel, front, w, h);
      projectedView = view;
    }
    scheduleFrame(time, tracking || fading || Boolean(focusTransition));
  }

  function nextIdleFrame(time) {
    let delay = Infinity;
    for (const phase of idlePhases) {
      const beat = (time + phase * idle.cycle) % idle.cycle;
      if (beat < idle.duration) return idle.frameDelay;
      delay = Math.min(delay, (idle.cycle - beat) * 1000);
    }
    return Math.max(24, delay);
  }

  function positionLabels(toPixel, front, w, h) {
    const labelRects = [];
    projected = points.map(point => {
      const [lx, ly] = toPixel([point.x, point.lead ? 2.44 : 2.35, point.z]);
      const [rx, ry] = toPixel([point.x, 1.52, point.z]);
      return { point, lx, ly, rx, ry, depth: dot([point.x, 1.52, point.z], front) };
    });
    for (const { point, lx, ly, depth } of [...projected].sort((a, b) => Number(b.point.active) - Number(a.point.active) || b.depth - a.depth)) {
      const label = point.label;
      const left = lx - point.labelWidth / 2 - 3;
      const right = lx + point.labelWidth / 2 + 3;
      const positions = point.inMeeting ? [ly, ly - 27, ly + 27, ly - 54] : [ly];
      const top = positions.find(candidate => candidate > 25 && candidate < h && (point.active || !labelRects.some(rect =>
        left < rect.right && right > rect.left && Math.abs(candidate - rect.y) < 25)));
      const visible = lx > 0 && lx < w && top !== undefined;
      label.style.visibility = visible ? "visible" : "hidden";
      if (visible) {
        label.style.left = lx + "px";
        label.style.top = top + "px";
        labelRects.push({ left, right, y: top });
      }
    }
    for (const area of areaLabels) {
      const [x, y] = toPixel([area.x, area.labelHeight ?? 2.58, area.labelZ ?? area.z - .42]);
      const half = area.label.offsetWidth / 2 + 3;
      const left = x - half;
      const right = x + half;
      const top = [y, y - 27, y + 27].find(candidate => candidate > 25 && candidate < h &&
        !labelRects.some(rect => left < rect.right && right > rect.left && Math.abs(candidate - rect.y) < 25));
      const visible = left > 0 && right < w && top !== undefined;
      area.label.style.visibility = visible ? "visible" : "hidden";
      if (visible) {
        area.label.style.left = x + "px";
        area.label.style.top = top + "px";
        labelRects.push({ left, right, y: top });
      }
    }
  }

  function positionWalkLabels(walk, w, h) {
    const visible = [];
    for (const point of points) {
      const delta = [point.x - walk.eye[0], 2.24 - walk.eye[1], point.z - walk.eye[2]];
      const depth = dot(delta, walk.front);
      point.label.style.visibility = "hidden";
      if (depth < .55 || depth > 8.2) continue;
      const scale = .755 * h / depth;
      const x = w / 2 + dot(delta, walk.right) * scale;
      const y = h / 2 - dot(delta, walk.up) * scale;
      const half = point.labelWidth / 2 + 4;
      if (x < half || x > w - half || y < 55 || y > h - 16 || !walk.canSee(point)) continue;
      visible.push({ point, x, y, half, depth });
    }
    const rectangles = [];
    for (const { point, x, y, half } of visible.sort((a, b) => a.depth - b.depth)) {
      const left = x - half;
      const right = x + half;
      if (rectangles.some(rect => left < rect.right && right > rect.left && Math.abs(y - rect.y) < 24)) continue;
      Object.assign(point.label.style, { visibility: "visible", left: x + "px", top: y + "px" });
      rectangles.push({ left, right, y });
    }
  }

  function requestDraw() {
    if (!drawQueued) {
      drawQueued = true;
      requestAnimationFrame(render);
    }
  }

  function upload(index, geometry) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[index]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geometry.data), gl.STATIC_DRAW);
    counts[index] = geometry.data.length / vertexSize;
  }

  function setAgents(agents, selected, running, attendees, ideas) {
    const invited = new Map(attendees.filter(id => id !== meetingAnalystId).map((id, index) => [id, index]));
    for (const area of areaLabels) {
      if (area.id) area.label.setAttribute("aria-expanded", String(selected === area.id));
    }
    const analyst = agents.find(agent => agent.id === meetingAnalystId);
    const specialists = agents.filter(agent => !agent.director && agent !== analyst);
    const baseSeats = 6;
    const baseRows = Math.ceil(Math.min(specialists.length, baseSeats) / 2);
    const rows = baseRows + Math.ceil(Math.max(0, specialists.length - baseSeats) / 3);
    const front = Math.max(8.25, firstRow + (rows - 1) * rowSpacing + roomDepth / 2 + 1.44);
    boardDepth = front - boardBack;
    boardCenterZ = (front + boardBack) / 2;
    const outline = officeOutline(boardWidth / 2, boardBack, front);
    const stations = [];
    const lead = agents.find(agent => agent.director);
    if (lead) stations.push({ agent: lead, type: "director", x: -columnSpacing, z: -.76, index: -1 });
    if (analyst) stations.push({ agent: analyst, type: "meeting", x: meetingArea.x, z: meetingArea.z });
    for (const [index, agent] of specialists.entries()) {
      const expansion = index - baseSeats;
      const col = index < baseSeats ? index % 2 : expansion % 3;
      const row = index < baseSeats ? Math.floor(index / 2) : baseRows + Math.floor(expansion / 3);
      const x = (col - 1) * columnSpacing;
      const z = firstRow + row * rowSpacing;
      stations.push({ agent, type: roomFor(agent), x, z, index });
    }
    for (const station of stations) {
      station.active = selected === station.agent.id;
      station.running = running.has(station.agent.id);
      station.phase = idlePhase(station.agent.id);
      if (station.type === "meeting") {
        station.rx = analystSeat.x;
        station.rz = analystSeat.z;
        continue;
      }
      station.deskX = station.x + (station.agent.director ? .94 : .30);
      station.deskZ = station.z + (station.agent.director ? .58 : .51);
      station.rx = station.deskX + chairOffset.x;
      station.rz = station.deskZ + chairOffset.z;
      const seat = invited.get(station.agent.id);
      if (seat !== undefined && seat < meetingSeats) {
        station.meetingSeat = seat < seatOffsets.length ? 1 : -1;
        station.rx = meetingTable.x + seatOffsets[seat % seatOffsets.length];
        station.rz = meetingTable.z - station.meetingSeat * .99;
      }
    }
    const layout = stations.map(({ type }) => type).join("/");
    const coarse = stations.length > 8;
    if (layout !== staticSignature) {
      const staticScene = new Geometry(true);
      const glass = new Geometry();
      const neon = new Geometry();
      officePlatform(staticScene, boardWidth / 2, boardBack, front, outline);
      corridorInlay(staticScene, front, rows);
      meetingRoom(staticScene, glass, meetingArea.x, meetingArea.z, Boolean(analyst));
      coffeeCorner(staticScene, neon, sharedRooms[1].x, sharedRooms[1].z);
      lounge(staticScene, columnSpacing, 4.28);
      const lampsNow = [...loungeLamps(columnSpacing, 4.28), ...coffeeLamps(sharedRooms[1].x, sharedRooms[1].z)];
      lampData = new Float32Array(12).fill(0);
      lampsNow.slice(0, 4).forEach((lamp, i) => lampData.set(lamp, i * 3));
      for (let i = lampsNow.length; i < 4; i++) lampData.set([0, -99, 0], i * 3);
      lampSpot = { x: lampsNow[0][0], z: lampsNow[0][2] + .47 };
      coffeeBoard(staticScene);
      if (baseRows === 3) entryGarden(staticScene, columnSpacing + 1.18, firstRow + 1.31 * rowSpacing);
      for (const side of [-1, 1]) {
        plant(staticScene, side * 7.98, 2.78, 1.51, "#997451", "#658354");
        for (let row = 0; row < rows; row++) {
          const x = side * (boardWidth / 2 - .25);
          const z = firstRow + row * rowSpacing;
          plant(staticScene, x, z + 1.50, 1.10, "#b0a286", "#5e7950");
        }
      }
      for (const { type, x, z, index, deskX, deskZ } of stations) {
        if (type === "meeting") continue;
        if (type === "director") directorRoom(staticScene, x, z);
        else room(staticScene, x, z, type);
        workstation(staticScene, deskX, deskZ, themes[type], Math.max(0, index));
      }
      headData = new Float32Array(72);
      headCount = 0;
      for (const { type, deskX, deskZ } of stations) {
        if (type === "meeting" || headCount >= 24) continue;
        headData.set([deskX - deskLamp.x, deskLamp.y, deskZ + deskLamp.z], headCount * 3);
        headCount++;
      }
      furniture = staticScene.obstacles;
      upload(0, staticScene);
      const shell = new Geometry(true);
      interiorShell(shell, outline, boardBack, front);
      upload(3, shell);
      upload(4, glass);
      upload(5, neon);
      staticSignature = layout;
    }
    const visibleIdeas = ideas.slice(0, 8);
    const nextIdeaSignature = JSON.stringify(visibleIdeas.map(idea => [idea.id, idea.body]));
    if (nextIdeaSignature !== ideaSignature) {
      const letters = new Geometry();
      const { width, height, y } = boardSurface;
      const x = ideaBoard.x - (noteSize.base + noteSize.depth / 2 + .003);
      const z = ideaBoard.z;
      letters.decal([[x, y - height / 2, z - width / 2], [x, y - height / 2, z + width / 2],
        [x, y + height / 2, z + width / 2], [x, y + height / 2, z - width / 2]]);
      paintBoardIdeas(ideaArt, visibleIdeas);
      updateDecalTexture(gl, ideaTexture, ideaArt);
      upload(6, letters);
      ideaSignature = nextIdeaSignature;
    }
    const appearances = JSON.stringify(stations.map(({ agent, rx, rz, running, meetingSeat }) => [agent.id, rx, rz, agent.color, agent.style, agent.face, running, meetingSeat]));
    if (appearances !== robotSignature) {
      const robots = new Geometry(coarse);
      for (const { rx, rz, agent, running, phase, meetingSeat, type } of stations) {
        const start = robots.data.length;
        const headOfTable = type === "meeting";
        const seated = Boolean(meetingSeat) || headOfTable;
        robot(robots, rx, rz, agent, running, phase, seated);
        if (!seated) continue;
        const cos = headOfTable ? 0 : meetingSeat;
        const sin = headOfTable ? 1 : 0;
        for (let i = start; i < robots.data.length; i += vertexSize) {
          const data = robots.data;
          const dx = data[i] - rx, dz = data[i + 2] - rz;
          const nx = data[i + 3], nz = data[i + 5];
          const px = data[i + 10] - rx, pz = data[i + 11] - rz;
          data[i] = rx + (dx * cos - dz * sin) * .77;
          data[i + 2] = rz + (dx * sin + dz * cos) * .77;
          data[i + 3] = nx * cos - nz * sin;
          data[i + 5] = nx * sin + nz * cos;
          data[i + 10] = rx + (px * cos - pz * sin) * .77;
          data[i + 11] = rz + (px * sin + pz * cos) * .77;
        }
      }
      upload(1, robots);
      robotSignature = appearances;
    }
    const visibleNotes = visibleIdeas.length;
    const indicators = JSON.stringify([visibleNotes, stations.map(({ x, z, active, running, meetingSeat }) => [x, z, active, running, meetingSeat])]);
    if (indicators !== indicatorSignature) {
      const markers = new Geometry();
      boardNotes(markers, visibleNotes);
      for (const { type, x, z, active, running, agent, deskX, deskZ, meetingSeat } of stations) {
        if (type === "meeting") {
          if (active) trim(markers, x, z, "#f6c979", meetingArea.width, meetingArea.depth);
          continue;
        }
        if (active) trim(markers, x, z, "#f6c979",
          agent.director ? directorSize.width : roomWidth, agent.director ? directorSize.depth : roomDepth);
        if (running && !meetingSeat) workingDisplay(markers, deskX, deskZ);
      }
      upload(2, markers);
      indicatorSignature = indicators;
    }
    const previous = new Map(points.map(point => [point.id, point.label]));
    points = stations.map(({ agent, active, running, rx, rz, type, x, z, meetingSeat }) => {
      const button = previous.get(agent.id) || document.createElement("button");
      previous.delete(agent.id);
      button.type = "button";
      button.className = "scene-label" + (active ? " selected" : "") + (running ? " working" : "") + (agent.director ? " director-label" : "");
      button.style.setProperty("--robot", agent.color);
      button.title = [agent.name, rooms[type], running ? "Çalışıyor" : "İstek bekliyor"].join(" · ");
      button.setAttribute("aria-expanded", String(active));
      button.setAttribute("aria-controls", agent.director ? "director-dialog" : "agent-pane");
      if (button.dataset.name !== agent.name + "|" + getLanguage()) {
        const icon = document.createElement("i");
        icon.className = "label-dot";
        const name = document.createElement("span");
        const shown = t(agent.name);
        name.textContent = shown.length > 27 ? shown.slice(0, 25) + "…" : shown;
        button.replaceChildren(icon, name);
        button.dataset.name = agent.name + "|" + getLanguage();
        button.onclick = () => onSelect(agent.id);
      }
      if (!button.parentNode) labels.append(button);
      return { id: agent.id, name: agent.name, label: button, labelWidth: button.offsetWidth || 60, x: rx, z: rz, roomX: x, roomZ: z, active,
        lead: agent.director, resident: type === "meeting", inMeeting: Boolean(meetingSeat) || type === "meeting" };
    });
    for (const button of previous.values()) button.remove();
    walker.setLayout({
      outline,
      spawn: lead ? { x: stations[0].rx, z: stations[0].rz + 2.45 } : { x: 0, z: front - .62 },
      agents: [...points, { id: meetingId, x: meetingArea.x, z: meetingArea.z + meetingArea.depth / 2 - .53, action: "Toplantı odasını aç" },
        { id: ideaBoardId, x: ideaBoard.x - .99, z: ideaBoard.z + .17, action: "Fikir panosunu aç" },
        ...(lampSpot ? [{ id: themeLampId, x: lampSpot.x, z: lampSpot.z, y: .9, get action() { return nightTarget ? "Açık moda geç" : "Karanlık moda geç"; } }] : [])],
      obstacles: [...furniture, ...points.map(point => ({ x: point.x, z: point.z - .10, width: .88, depth: .69 }))],
    });
    working = stations.some(station => station.running);
    idlePhases = stations.filter(station => !station.running).map(station => station.phase);
    projectedView = undefined;
    requestDraw();
  }

  function camera(action) {
    focusTransition = undefined;
    if (action === "reset") {
      focusId = null;
      yaw = defaultYaw;
      pitch = defaultPitch;
      zoom = 1;
    } else {
      zoom = clamp(zoom * (action === "in" ? 1.17 : .855), .62, 2.65);
    }
    requestDraw();
  }

  function focus(id) {
    if (!walking && !reducedMotion.matches && overviewProjection && focusId !== id) {
      focusTransition = { ...overviewProjection, start: performance.now() / 1000 };
    }
    focusId = id;
    zoom = 1;
    requestDraw();
  }

  function setFocusInset(horizontal, vertical) {
    if (horizontal === focusInset[0] && vertical === focusInset[1]) return;
    focusInset = [horizontal, vertical];
    requestDraw();
  }

  function setView(mode, captureMouse) {
    const next = mode === "walk";
    if (walking === next) return;
    walking = next;
    focusTransition = undefined;
    walker.setEnabled(walking, captureMouse);
    canvas.parentElement.dataset.view = mode;
    walkControls.hud.hidden = !walking;
    mouse = undefined;
    drag = undefined;
    projectedView = undefined;
    requestDraw();
  }

  function scheduleTracking() {
    if (reducedMotion.matches || trackingTimer !== undefined) return;
    trackingTimer = setTimeout(requestDraw, 30);
  }

  function stopTracking() {
    if (!mouse) return;
    mouse = undefined;
    scheduleTracking();
  }

  canvas.parentElement.addEventListener("pointermove", event => {
    if (walking || event.pointerType !== "mouse") return;
    mouse = { x: event.clientX, y: event.clientY };
    if (!drag) scheduleTracking();
  });
  canvas.parentElement.addEventListener("pointerleave", stopTracking);
  window.addEventListener("blur", stopTracking);

  canvas.addEventListener("wheel", event => {
    if (walking || event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    camera(event.deltaY < 0 ? "in" : "out");
  }, { passive: false });

  canvas.addEventListener("pointerdown", event => {
    if (walking || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag = { id: drag.id, x: event.clientX, y: event.clientY, moved: drag.moved + Math.hypot(dx, dy) };
    yaw -= dx * .008;
    pitch = clamp(pitch + dy * .006, .24, 1.26);
    requestDraw();
  });
  canvas.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (mouse) scheduleTracking();
    if (moved > 5) return;
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const target = projected
      .map(item => ({ ...item, distance: Math.hypot(item.rx - x, item.ry - y) }))
      .filter(item => item.distance < 34)
      .sort((a, b) => a.distance - b.distance || b.depth - a.depth)[0];
    if (target) {
      onSelect(target.point.id);
    } else if (floorAt) {
      const [worldX, worldZ] = floorAt(x, y);
      if (lampSpot && Math.hypot(worldX - lampSpot.x, worldZ - (lampSpot.z - .47)) < .6) {
        onSelect(themeLampId);
        return;
      }
      if (Math.abs(worldX - ideaBoard.x) < 1.15 && Math.abs(worldZ - ideaBoard.z) < boardSurface.width / 2) {
        onSelect(ideaBoardId);
        return;
      }
      if (Math.abs(worldX - meetingArea.x) < meetingArea.width / 2 && Math.abs(worldZ - meetingArea.z) < meetingArea.depth / 2) {
        onSelect(meetingId);
        return;
      }
      const room = points.find(point =>
        Math.abs(worldX - point.roomX) < (point.lead ? directorSize.width : roomWidth) / 2 &&
        Math.abs(worldZ - point.roomZ) < (point.lead ? directorSize.depth : roomDepth) / 2);
      if (room) onSelect(room.id);
    }
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
    if (mouse) scheduleTracking();
  });
  new ResizeObserver(requestDraw).observe(canvas);
  document.addEventListener("visibilitychange", requestDraw);
  reducedMotion.addEventListener("change", requestDraw);
  function setNight(on) {
    nightTarget = on ? 1 : 0;
    requestDraw();
  }

  return { setAgents, camera, focus, setFocusInset, setView, setNight, setWalkPaused: walker.setPaused };
}
