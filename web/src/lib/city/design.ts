import {parked} from "../../game/content/vehicleShapes";
import {ROUNDABOUTS} from "./roadNetwork";
import {shores} from "./sound";
import {civicSignals} from "./civic";
type Box = [number, number, number, number, number, number, string, number?];
export function design(fallen:Set<string>) {
  const poles:{id:string;x:number;z:number}[]=[];
  const petals:Box[]=[],
    stone: Box[] = [],
    light: Box[] = [];
  const cream = "#d4c3a4",
    iron = "#32414a",
    bronze = "#87603b",
    gold = "#ffcf79",
    green = "#377774";
  const inRoundabout = (x: number, z: number) =>
    ROUNDABOUTS.some((rb) => Math.hypot(x - rb.x, z - rb.z) < rb.radius + rb.roadWidth * 0.5 + 4);
  // Street lamps with cantilever arms, crossing stripes and planted medians.
  for (const s of shores) {
    for (let j = -s.m; j < s.m; j++) {
      const z = s.z + j * s.d;
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = s.x + sign * 10.18,
            Z = z + 24 + i * 29;
          if (inRoundabout(x, Z)) continue;
          const id=x+","+Z;
          if(fallen.has(id)){
            stone.push([x+sign*4.4,.34,Z,8.8,.26,.26,iron],[x+sign*8.8,.44,Z,1,.65,.7,cream]);
            continue;
          }
          poles.push({x,z:Z,id});
          stone.push(
            [x, 4.6, Z, 0.26, 9.2, 0.26, iron],
            [x, 1, Z, 0.63, 2, 0.63, iron],
            [x - sign * 1.45, 9, Z, 3.2, 0.25, 0.32, iron],
          );
          light.push([x - sign * 2.9, 8.83, Z, 1.45, 0.24, 0.7, "#fff4ca"]);
          if (j % 2 && i === 1)
            stone.push([x + sign * 0.89, 6.5, Z, 1.65, 3, 0.16, s.color]);
        }
        if (s.x === 0 && Math.abs(z) < 300 && z !== 0) continue;
        if (inRoundabout(s.x + sign * 14, z + sign * 15)) continue;
        if(shores.indexOf(s)>2)for (let i = -4; i <= 4; i++)
          stone.push([
            s.x + 2.1 * i,
            0.14,
            z + sign * 16,
            1.25,
            0.05,
            4.1,
            "#dcd8c6",
          ]);
        stone.push(
          [s.x + sign * 14, 4, z + sign * 15, 0.36, 8, 0.36, iron],
          [s.x + sign * 12, 7.8, z + sign * 15, 5, 0.3, 0.3, iron],
          [s.x + sign * 10, 6.8, z + sign * 15, 1.1, 2.65, 0.9, "#c99934"],
        );
        const timed = s.x===0 && civicSignals.includes(z);
        if(timed) stone.push([sign*14,2.9,z+sign*15,.52,.9,1.06,iron]);
        light.push(
          [s.x + sign * 10, 7.5, z + sign * 15, 0.6, 0.55, 1, "#4f3028"],
          [s.x + sign * 10, 6.1, z + sign * 15, 0.6, 0.55, 1, timed?"#233c3c":"#66d4a4"],
        );
      }
    }
  }
  // Crown Park, white stone paths around the reservoir.
  for (const side of [-1, 1]) {
    for (const z of [-314, -4])
      stone.push([side * 77, 0.02, z + 157, 121, 0.06, 296, "#63844c"]);
    stone.push(
      [side * 136, 0.09, 0, 4, 0.08, 616, cream],
      [side * 18, 0.12, 0, 4, 0.09, 616, cream],
    );
    for (let j = -15; j <= 15; j++) {
      const a = (j * Math.PI) / 15;
      stone.push([
        -76 + Math.cos(a) * 54,
        0.24,
        -180 + Math.sin(a) * 98,
        12,
        0.38,
        13,
        cream,
      ]);
    }
  }
  for(const {x,z} of parked){
    stone.push([x,.071,z,8.6,.078,11.9,"#4d5156"]);
    for(const side of [-1,1])stone.push([x,.119,z+side*5.65,7.92,.012,.114,cream]);
  }
  // Raised perennial beds facing the post office and a long reading bench.
  for(let j=0;j<6;j++){
    const z=-185-18*j;
    stone.push([-13,.51,z,4,1.03,12,cream],[-13,1,z,3.65,.22,11.5,"#654534"]);
    for(let k=0;k<23;k++){
      const x=-13+Math.sin(k*14)*1.28,t=z-5+k*.45;
      petals.push([x,1.34,t,1.32,.83+Math.sin(k)*.4,1.34,k%2?"#337054":"#699541",Math.sin(k)*.37]);
      for(let i=0;i<4;i++){
        const a=i*2.4+k;
        petals.push([x+.33*Math.cos(a),1.78+.19*Math.sin(k)+.09*Math.sin(a*3),t+.32*Math.sin(a),
          .32,.29,.31,["#ffad39","#e55348","#fff3ca","#e77764"][k%4],a]);
      }
    }
    for(const dz of [-2,2])stone.push([-10,.5,z+dz,1.1,1,.23,iron]);
    for(let n=0;n<3;n++)stone.push([-10.45+n*.39,1,z,.35,.18,5,"#b26539"]);
  }
  // The north clock gate and the fluted Meridian tower.
  for (const side of [-1, 1]) {
    stone.push(
      [side * 24, 24, -692, 11, 48, 11, "#905640"],
      [side * 24, 46, -692, 13, 3, 14, cream],
      [side * 24, 50, -692, 8, 6, 8, green],
    );
    for (let i = -1; i <= 1; i++)
      stone.push([side * 24 + i * 3, 22, -686, 1, 43, 1, cream]);
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * Math.PI) / 24;
      stone.push([
        side * Math.cos(a) * 19,
        18 + Math.sin(a) * 18,
        -692,
        3,
        5,
        10,
        cream,
        side * a + Math.PI / 2,
      ]);
    }
  }
  stone.push([0, 40, -694, 50, 9, 10, bronze], [0, 45, -694, 52, 2, 11, cream]);
  const x = 65,
    z = -895;
  for (let i = 0; i < 7; i++) {
    const y = [0, 40, 80, 207, 250, 273, 294, 310],
      w = [78, 64, 49, 38, 29, 19, 10][i],
      h = y[i + 1] - y[i];
    stone.push([x, y[i] + h / 2, z, w, h, w, "#9c825d"]);
    for (const sign of [-1, 1])
      for (let j = -4; j <= 4; j++) {
        const a = j * w * 0.105;
        stone.push(
          [x + a, y[i] + h / 2, z + sign * w * 0.5, w * 0.052, h, 1.6, iron],
          [x + sign * w * 0.5, y[i] + h / 2, z + a, 1.6, h, w * 0.052, iron],
        );
      }
    for (let k = 4; k < h; k += 4)
      stone.push([x, y[i] + k, z, w + 2, 0.75, w + 2, cream]);
    light.push([x, y[i + 1], z, w + 2, 1.5, w + 2, gold]);
  }
  stone.push([x, 330, z, 3.2, 45, 3.2, bronze]);
  light.push([x, 359, z, 1, 19, 1, gold]);
  // Theatre Canyon
  for (const sign of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const a = sign * (46 + j * 9),
        b = -840 + (j ? 1 : -1) * 54;
      if (sign > 0 && !j) continue;
      stone.push(
        [a, 49, b, 50, 98, 66, "#403b46"],
        [a, 106, b, 41, 18, 52, iron],
      );
      // Recessed ticket hall behind a brass marquee, with rhythmic bays
      // along both theatre walls. All ground trim stays inside the plinth.
      for(let k=-5;k<=5;k++){
        const x=a-sign*24.96,z=b+5.87*k;
        stone.push([x,3.21,z,.17,5.82,5.66,"#193746"],
          [x-sign*.09,2.2,z,.12,3.88,4.83,"#305160"],
          [x-sign*.18,2.23,z,.082,4,.105,bronze],
          [x-sign*.18,3.94,z,.084,.21,5.17,bronze],
          [x-sign*.16,3.13,z-2.77,.28,6.26,.32,cream],
          [x-sign*.58,5.8,z,1.45,.34,5.88,iron]);
        light.push([x-sign*1.16,5.62,z,.21,.075,5.58,"#ffc16f"]);
        for(let j=-1;j<=1;j++)light.push([x-sign*.16,4.73,z+j*1.59,.067,.73,1.32,j?"#c6844e":"#ffc670"]);
      }
      for (let k = 0; k < 17; k++)
        stone.push([a, 8 + k * 5.2, b, 51, 0.8, 67, "#988472"]);
      for (let k = -3; k <= 3; k++)
        stone.push([a + k * 7, 47, b, 1, 94, 67, "#c49d79"]);
      light.push([a, 7, b, 55, 2, 71, sign === 1 ? "#fe6751" : "#ffd987"]);
    }
  // Four different civic centres.
  for (const sign of [-1, 1])
    for (const j of [-1, 1]) {
      const u = sign * 64,
        v = j * 48;
      for (let n = 0; n < 8; n++) {
        const a = 1120 + u + (n % 4) * 9,
          b = v + (n < 4 ? -9 : 9);
        stone.push(
          [a, 4, b, 8, 8, 16, "#9d4836"],
          [a, 8.2, b, 9, 0.7, 17, cream],
          [a, 3.3, b - j * 9, 8, 1, 3, n % 2 ? green : "#d38746"],
        );
      }
      for (let k = 0; k < 6; k++)
        stone.push([
          -1150 + u,
          4 + k * 7,
          v,
          65 - 7 * k,
          7,
          62 - 7 * k,
          k % 2 ? "#779555" : "#beb39b",
        ]);
      for (let k = 0; k < 12; k++) {
        const ang = k * 0.28;
        stone.push(
          [
            1140 + u + Math.sin(ang) * 8,
            5 + k * 10,
            -840 + v,
            52 - k,
            10,
            49 - k,
            "#466477",
          ],
          [
            1140 + u + Math.sin(ang) * 8,
            10 + k * 10,
            -840 + v,
            54 - k,
            0.86,
            51 - k,
            "#ccddd8",
          ],
        );
      }
      for (let k = 0; k < 6; k++)
        stone.push(
          [-1150 + u, 13, 840 + v + k * 4, 43, 26, 3.6, "#88452e"],
          [-1150 + u, 26, 840 + v + k * 4, 45, 1.2, 4, "#433839"],
        );
      stone.push([-1150 + u, 30, 840 + v, 6, 60, 6, "#7a4330"]);
      // Exchange train shed, repeated vaulted steel ribs.
      for (let k = -8; k <= 8; k++) {
        const a = k * 0.16;
        stone.push([
          u + Math.sin(a) * 39,
          10 + Math.cos(a) * 36,
          840 + v,
          6.6,
          1.6,
          64,
          "#598393",
          -a,
        ]);
        for (let t = -3; t <= 3; t++)
          stone.push([
            u + Math.sin(a) * 39,
            11 + Math.cos(a) * 36,
            840 + v + t * 10,
            6.6,
            2,
            1.4,
            cream,
            -a,
          ]);
      }
      for (const edge of [-1, 1])
        for (let t = -3; t <= 3; t++)
          stone.push([u + edge * 37, 11, 840 + v + t * 10, 2, 22, 2, iron]);
    }
  // Only solid, upright ground-floor modules. Exclude trim, planting,
  // suspended lights, footpaths, and the lamp assemblies registered separately.
  const structures=stone.filter(([,y,,w,h,d,,tilt])=>
    !tilt && y-h/2<=.51 && h>=3 && ((w>=1&&d>=1)||(h===8&&w===.36)));
  return { stone, light, poles, structures,petals };
}
