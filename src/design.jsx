import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuote, useTitle } from "./site";
import { prepare, makeTile, render } from "./configurator-engine";
import { useFabrics, FabricPicker, Swatch, fabricImg, fabricName, TYPE_LABEL } from "./fabrics";
import { WOODS, FINISHES, WoodPhoto, woodName } from "./woods";

/* ==================================================================== bases */
/* A base sofa is a photo pair of the same shot: a light version (gives the
   shading) and a dark one (gives the outline). Parts are drawn as polygons on
   the photo; everything upholstered that is not a part is the body.
   To add a base: put both photos in /public, add an entry, trace its parts. */

export const DESIGNS = {
  "arc-sofa": {
    name: "Arc Sofa",
    line: "Rounded arms, deep seat, solid wood base.",
    shown: "3-Seater",
    variants: {
      "2-Seater": {
        light: "/2seater-ivory.jpg", dark: "/2seater-onyx.jpg", woodTop: 590, floorY: 628,
        view: { x: 50, y: 300, w: 1090, h: 425 },
        parts: [{ key: "cushions", label: "Back cushions", polys: [
          [[246, 363], [420, 358], [592, 361], [594, 430], [594, 490], [420, 492], [243, 490], [241, 426]],
          [[597, 361], [780, 358], [957, 363], [961, 426], [965, 490], [780, 492], [597, 490], [597, 430]],
        ] }, { key: "seats", label: "Seat cushions", polys: [
          [[205, 497], [596, 494], [600, 540], [596, 592], [185, 592], [170, 560], [172, 530], [185, 510]],
          [[600, 494], [1000, 497], [1035, 515], [1045, 550], [1040, 580], [1025, 592], [602, 592]],
        ] }],
      },
      "3-Seater": {
        light: "/arc3-ivory.jpg", dark: "/arc3-onyx.jpg", crisp: true, woodTop: 636, floorY: 660,
        view: { x: 40, y: 240, w: 1456, h: 567 },
        // contours follow the real cushion edges. The back cushions run on behind the pillows and seats; then back pillows, front ones over them, then the seats they sit on
        parts: [{ key: "cushions", label: "Back cushions", z: -1, over: 1.5, polys: [
          [[400, 306], [623, 306], [623, 318.5], [621.5, 327.5], [621.6, 336.5], [622.7, 345.5], [623.5, 354.5], [623.5, 363.5], [623.9, 372.5], [624.5, 381.5], [624.5, 390.5], [623.7, 399.5], [623.6, 408.5], [624.1, 417.5], [623.5, 426.5], [622.5, 435.5], [622.5, 444.5], [621.6, 453.5], [621.5, 462.5], [620.9, 471.5], [619.8, 480.5], [617.7, 489.5], [618.4, 498.5], [618.5, 504.5], [618.5, 514], [400, 514]],
          [[623, 306], [915.5, 306], [915.5, 318.5], [914.7, 327.5], [914.5, 336.5], [913.5, 345.5], [913.1, 354.5], [912.5, 363.5], [912.5, 372.5], [912.5, 381.5], [912.5, 390.5], [912.9, 399.5], [913.5, 408.5], [913.5, 417.5], [913.5, 426.5], [914.5, 435.5], [914.5, 444.5], [915.5, 453.5], [915.4, 462.5], [915.6, 471.5], [917.6, 480.5], [919.5, 489.5], [919.6, 498.5], [920.5, 504.5], [920.5, 514], [618.5, 514], [618.5, 504.5], [618.4, 498.5], [617.7, 489.5], [619.8, 480.5], [620.9, 471.5], [621.5, 462.5], [621.6, 453.5], [622.5, 444.5], [622.5, 435.5], [623.5, 426.5], [624.1, 417.5], [623.6, 408.5], [623.7, 399.5], [624.5, 390.5], [624.5, 381.5], [623.9, 372.5], [623.5, 363.5], [623.5, 354.5], [622.7, 345.5], [621.6, 336.5], [621.5, 327.5], [623, 318.5]],
          [[915.5, 306], [1135, 306], [1135, 514], [920.5, 514], [920.5, 504.5], [919.6, 498.5], [919.5, 489.5], [917.6, 480.5], [915.6, 471.5], [915.4, 462.5], [915.5, 453.5], [914.5, 444.5], [914.5, 435.5], [913.5, 426.5], [913.5, 417.5], [913.5, 408.5], [912.9, 399.5], [912.5, 390.5], [912.5, 381.5], [912.5, 372.5], [912.5, 363.5], [913.1, 354.5], [913.5, 345.5], [914.5, 336.5], [914.7, 327.5], [915.5, 318.5]],
        ] }, { key: "pillows", label: "Scatter pillows", over: 2.5, angles: [-9, 9, -9, 9], cast: [0, 0, 1, -1], polys: [
          [[365.6, 311.2], [364.2, 311.2], [363.3, 311.7], [362.6, 312.3], [362.4, 313.2], [362.7, 315.8], [362.6, 318.2], [362.1, 319.1], [360.1, 320.5], [359.5, 321.9], [358.2, 322.2], [333.8, 322.2], [330.8, 322.7], [325.2, 322.8], [321.8, 323.2], [309.2, 323.2], [305.8, 323.7], [292.2, 323.8], [288.8, 324.2], [277.8, 324.2], [249.2, 320.3], [244.8, 320.1], [235.2, 317.9], [230.8, 317.2], [224.2, 315.4], [217.8, 314.2], [215.8, 314.4], [212.8, 315.4], [211.2, 316.3], [209.5, 318.2], [209, 319.2], [208.3, 322.8], [208.9, 326.8], [210.1, 330.2], [213.3, 337.8], [217.9, 350.7], [219.3, 353.1], [222.7, 355.3], [225, 357.8], [225.8, 359.2], [228.8, 367.8], [231, 371.2], [231.2, 372.8], [231, 374.2], [229.2, 377.2], [228.8, 378.2], [229, 381.2], [231.8, 388.2], [234.1, 394.8], [236.5, 400.8], [238.1, 407.8], [240.9, 416.2], [243.1, 424.8], [244.1, 427.7], [245, 429.6], [247.5, 432.2], [248.1, 433.8], [248.2, 435.2], [247.8, 439.2], [249.2, 443.8], [248.8, 449.8], [249.7, 456.2], [249.8, 459.8], [250.3, 463.2], [250.9, 464.8], [253.1, 467.8], [253.7, 470.2], [252.8, 473.8], [252.6, 476.8], [251.2, 483.2], [251.2, 494.2], [250.8, 498.2], [251.5, 501.7], [252.4, 503.3], [253.8, 503.6], [256.8, 503], [266.2, 499.6], [274.8, 497.1], [283.8, 494.8], [297.2, 491.9], [306.2, 490.6], [309.8, 489.8], [329.8, 487.8], [345.2, 486.7], [351.2, 485.8], [359.2, 485.7], [362.2, 485.3], [367.8, 485.2], [371.2, 484.8], [382.2, 484.7], [385.8, 484.2], [392.2, 484.2], [394.2, 483.6], [395.2, 482.6], [397, 477.2], [397.2, 474.8], [395.3, 464.8], [395.2, 458.8], [393.8, 451.8], [392.6, 438.8], [390.4, 429.2], [389, 420.2], [387.8, 415.8], [386.2, 406.2], [385.4, 403.2], [376.8, 373.8], [376, 369.8], [374.5, 364.8], [374, 364], [371.9, 363], [371.2, 361.7], [371.2, 359.8], [371.9, 358.6], [372.6, 356.2], [373.6, 354.2], [373.7, 352.2], [370.9, 343.2], [370.5, 340.8], [367.4, 331.8], [367.3, 330.2], [367.9, 328.5], [367.8, 327.7], [365.9, 325], [364.4, 324.2], [363.9, 323.7], [364.1, 323], [365.6, 322.2], [366.2, 321.2], [366.2, 312.8], [366.1, 311.8]],
          [[1333.1, 320.2], [1331.7, 318.8], [1330.2, 317.9], [1326.8, 316.9], [1324.2, 316.8], [1318.2, 317.8], [1312.8, 319.2], [1301.2, 321.1], [1276.8, 324.2], [1266.8, 324.2], [1263.8, 324.7], [1254.8, 325.2], [1246.8, 325.2], [1243.8, 324.8], [1239.8, 324.7], [1237.2, 324.3], [1233.2, 324.2], [1230.8, 323.8], [1222.2, 323.7], [1219.2, 323.3], [1212.8, 323.2], [1209.2, 322.8], [1188.2, 322.7], [1185.2, 322.2], [1171.2, 322.2], [1169.9, 321.9], [1168.6, 320.2], [1167.4, 320.2], [1166.8, 321.3], [1166.6, 324.7], [1166.1, 325.4], [1164.4, 326.2], [1163.8, 326.8], [1162.8, 329.8], [1161.5, 332.8], [1160.2, 337.2], [1158, 339.8], [1157.4, 341.2], [1157.2, 344.2], [1156.4, 346.8], [1156, 350.2], [1154.4, 354.8], [1153.8, 358.2], [1153.9, 360.1], [1154.4, 360.8], [1155.6, 361.5], [1156.1, 362.3], [1156.1, 364.2], [1154.8, 366.3], [1154, 369.2], [1152.3, 373.2], [1149.8, 382.8], [1148.5, 389.2], [1144.4, 403.2], [1143.5, 408.8], [1142.6, 412.8], [1140.4, 419.2], [1138.8, 429.2], [1137.8, 439.8], [1137.7, 443.2], [1136.8, 448.2], [1136.7, 452.2], [1135.9, 458.2], [1136.2, 460.8], [1136.2, 465.8], [1135.5, 469.8], [1134.5, 473.2], [1134.8, 479.2], [1136, 482.6], [1137.2, 483.5], [1141.2, 484.7], [1160.2, 484.7], [1163.2, 484.3], [1165.8, 484.2], [1169.2, 484.7], [1176.2, 484.8], [1185.2, 485.7], [1191.8, 485.8], [1199.2, 486.7], [1205.8, 486.8], [1211.8, 487.7], [1215.8, 487.8], [1218.2, 488.2], [1222.2, 488.3], [1224.8, 488.7], [1228.2, 488.8], [1232.8, 489.6], [1239.2, 490.3], [1258.2, 494.3], [1270.2, 497.6], [1276.8, 499.6], [1284.2, 502.5], [1287.2, 502.6], [1288.6, 502], [1289.3, 500.7], [1290.1, 497.2], [1289.7, 493.8], [1288.8, 490.8], [1288.8, 487.2], [1289.7, 481.8], [1289.8, 475.2], [1290.6, 471.2], [1291.2, 466.2], [1291.2, 459.2], [1289.8, 453.8], [1289.9, 450.8], [1291, 448.2], [1293.4, 445.6], [1293.9, 444.7], [1296.1, 436.2], [1299.7, 425.8], [1302.2, 415.8], [1302.8, 412.2], [1304.2, 407.2], [1308.8, 396.2], [1312.9, 384.8], [1315.6, 379.8], [1315.6, 376.2], [1314.2, 373.8], [1313.8, 372.2], [1313.8, 370.2], [1314.2, 368.8], [1316.9, 361.8], [1318, 359.8], [1319.2, 358.3], [1321.2, 357], [1323.2, 355.3], [1325, 353.2], [1326.9, 348.8], [1333.7, 329.2], [1334.2, 327.2], [1334.2, 322.8], [1333.8, 321.2]],
          [[367.1, 311], [366.8, 312.2], [366.8, 324.8], [367.1, 325.8], [368.4, 327.7], [368.7, 328.6], [367.9, 330.3], [367.8, 331.2], [371, 340.8], [371.4, 343.2], [374.2, 352.2], [374.1, 354.2], [372.9, 356.7], [372.6, 358.7], [371.9, 360.3], [371.8, 361.7], [372.4, 362.7], [374.1, 363.1], [374.9, 364.2], [376.5, 369.8], [377.3, 373.8], [385.9, 403.2], [386.7, 406.2], [388.3, 415.8], [389.5, 420.2], [390.9, 429.2], [393.1, 438.8], [394.3, 451.8], [395.7, 458.8], [395.8, 464.8], [397.7, 474.2], [397.5, 477.2], [396.1, 481.8], [395.3, 485.2], [395.4, 487.7], [395.8, 489.2], [396.4, 490], [397.2, 490.5], [399.8, 491.1], [404.8, 491.2], [412.8, 490.7], [415.2, 490.3], [419.8, 490.2], [422.2, 489.8], [426.2, 489.7], [434.8, 488.8], [439.8, 488.7], [442.8, 488.2], [448.2, 488.2], [450.8, 487.8], [455.8, 487.7], [458.8, 487.2], [481.8, 487.2], [484.8, 486.8], [489.8, 486.7], [492.8, 486.2], [525.2, 486.2], [528.2, 486.7], [533.8, 486.8], [538.2, 487.7], [548.2, 487.8], [551.2, 488.2], [555.8, 488.2], [560.8, 488.8], [576.2, 491.3], [581.8, 492.9], [587.2, 494.1], [590.2, 494.2], [593.2, 494], [596.2, 494.4], [600.2, 495.8], [601.2, 495.9], [601.9, 495.5], [602.2, 494.2], [602.2, 489.2], [602, 487.8], [599.8, 482.2], [597.5, 477.2], [596.2, 472.8], [594.2, 467.8], [592.7, 462.2], [588.1, 449.8], [586.2, 443.2], [584.6, 439.2], [581.2, 426.8], [578.6, 419.8], [577.2, 414.8], [574.5, 409.2], [573.7, 404.2], [569.9, 390.2], [566.9, 382.2], [566.5, 377.8], [564.9, 371.2], [562.1, 361.8], [560.5, 354.2], [557.9, 345.8], [556.3, 341.8], [553.8, 331.2], [553.6, 322.8], [551.4, 318.8], [549.2, 316.3], [547.8, 315.4], [544.8, 314.3], [542.2, 314.1], [538.8, 314.3], [526.8, 317.2], [508.8, 320.2], [499.8, 320.2], [496.8, 320.7], [444.8, 320.7], [441.2, 320.2], [435.2, 320.2], [431.8, 319.8], [425.8, 319.7], [411.2, 318.1], [406.2, 317.2], [399.8, 315.4], [393.2, 314.3], [389.8, 314.1], [377.8, 312.1], [369.8, 310.3], [368.2, 310.3]],
          [[1168.1, 315.2], [1166.7, 313.8], [1165.2, 312.9], [1163.2, 312.3], [1160.2, 312], [1142.2, 315.6], [1136.2, 316.2], [1130.8, 317.5], [1114.8, 320.2], [1107.2, 320.8], [1054.2, 320.7], [1051.2, 320.2], [1015.8, 320.2], [1004.8, 318.7], [988.2, 315.4], [984.2, 316.2], [982.2, 317.3], [981.4, 318.2], [980.9, 319.2], [980.6, 328.2], [980.3, 329.2], [978.4, 332.2], [976.2, 343.8], [973.4, 353.2], [971.7, 363.2], [968.4, 374.8], [967, 383.2], [964.4, 392.2], [964, 398.2], [960.6, 406.2], [957.9, 416.2], [954.9, 425.2], [954.5, 428.8], [949.1, 443.8], [945.9, 455.2], [941.6, 468.2], [939.9, 474.8], [936.6, 482.2], [933, 491.8], [932.8, 495.7], [933.1, 497], [934.2, 497.4], [941.8, 496.3], [944.8, 497.1], [946.2, 497.1], [956.8, 494.1], [969.8, 490.8], [985.2, 488.8], [1000.8, 487.2], [1011.2, 487.2], [1014.8, 486.8], [1024.2, 486.8], [1027.2, 487.2], [1056.2, 487.2], [1061.8, 488.2], [1085.2, 488.2], [1088.2, 488.7], [1093.8, 488.8], [1101.8, 489.7], [1106.8, 489.8], [1109.8, 490.2], [1115.8, 490.2], [1118.8, 490.7], [1126.2, 490.7], [1132.2, 490.1], [1134.2, 489.5], [1135.1, 489], [1136, 487.2], [1136.2, 485.2], [1134.3, 479.2], [1134, 473.2], [1135, 469.8], [1135.7, 465.8], [1135.7, 460.8], [1135.4, 458.2], [1136.2, 452.2], [1136.3, 448.2], [1137.2, 443.2], [1137.3, 439.8], [1138.3, 429.2], [1139.9, 419.2], [1142.1, 412.8], [1143, 408.8], [1143.9, 403.2], [1148, 389.2], [1149.3, 382.8], [1151.8, 373.2], [1153.5, 369.2], [1154.3, 366.2], [1155.6, 364.1], [1155.7, 363.2], [1155.4, 362.5], [1153.9, 361.1], [1153.4, 360.2], [1153.2, 358.2], [1153.9, 354.8], [1155.5, 350.2], [1155.8, 346.3], [1156.6, 344.7], [1156.9, 341.2], [1158, 338.8], [1159.7, 337.1], [1161, 332.8], [1163.6, 326.3], [1165.6, 324.8], [1166.1, 324.1], [1166.4, 319.3], [1166.9, 318.8], [1168.6, 318.7], [1169.1, 318.1], [1169, 316.7]],
        ] }, { key: "seats", label: "Seat cushions", z: 1, over: 1.5, tucked: true, cast: [-1, 1, 0], polys: [
          [[186.8, 548.2], [185.8, 559.8], [185.8, 571.8], [186.2, 574.8], [186.3, 580.8], [188.3, 590.8], [190.6, 598.2], [193.4, 603.8], [194.7, 605.7], [195.8, 607], [197.8, 608.3], [201.8, 610.3], [204.2, 611.1], [214.2, 612.7], [223.2, 612.8], [226.8, 613.2], [236.8, 613.2], [239.8, 613.7], [371.2, 613.8], [373.8, 613.7], [376.8, 613.2], [379.8, 613.4], [381.8, 613.2], [416.8, 613.2], [420.2, 612.8], [476.8, 612.8], [479.8, 613.2], [488.2, 613.2], [491.2, 612.8], [493.8, 612.8], [496.8, 613.2], [533.8, 613.2], [537.2, 613.7], [561.2, 613.8], [569.2, 613.2], [571.8, 612.8], [576.2, 612.7], [581.8, 611.7], [587.8, 609.8], [591.8, 607.6], [594.6, 605.1], [595.1, 604.2], [595.2, 600.2], [594.8, 596.8], [594.7, 575.8], [594.2, 572.2], [594.2, 569.2], [594.6, 566.8], [594.2, 563.8], [594.3, 553.2], [595, 550.9], [595.8, 550.4], [598.1, 549.8], [598.6, 548.7], [598.1, 547.5], [595.4, 546], [595.1, 545.6], [594.9, 544.7], [596.6, 541.2], [600.1, 535.8], [612.7, 518.8], [614.7, 515.2], [616.3, 511.8], [616.5, 510.8], [615.7, 509.5], [607.2, 501.4], [601.8, 497.2], [597.2, 495.2], [593.2, 494.5], [590.2, 494.7], [587.2, 494.6], [581.8, 493.4], [576.2, 491.8], [561.2, 489.3], [556.2, 488.8], [551.2, 488.7], [548.2, 488.2], [538.2, 488.2], [533.8, 487.3], [528.8, 487.2], [525.2, 486.8], [492.8, 486.8], [489.8, 487.2], [484.8, 487.3], [481.8, 487.7], [458.8, 487.8], [455.8, 488.2], [451.2, 488.2], [448.2, 488.7], [442.8, 488.8], [439.8, 489.2], [434.8, 489.3], [426.2, 490.2], [422.2, 490.3], [419.8, 490.7], [415.8, 490.8], [412.8, 491.2], [402.8, 491.8], [399.8, 491.6], [397.2, 491.1], [396.3, 490.6], [395.3, 489.2], [394.6, 485.4], [394.1, 484.8], [385.8, 484.8], [382.2, 485.2], [371.2, 485.2], [368.2, 485.7], [362.8, 485.8], [359.2, 486.2], [351.2, 486.3], [345.2, 487.2], [335.8, 487.8], [333.2, 488.2], [329.8, 488.3], [327.2, 488.7], [318.8, 489.3], [312.8, 490.2], [309.8, 490.3], [306.2, 491.1], [298.2, 492.2], [277.2, 496.9], [266.2, 500.1], [256.8, 503.5], [251.2, 504.5], [245.8, 507.3], [238.2, 510.6], [218.8, 520.1], [207.8, 526.8], [197.2, 534.8], [190.8, 540.8], [188.1, 544.2]],
          [[923.4, 509.8], [923.5, 510.8], [925, 516.2], [926.9, 519.8], [928.7, 523.8], [937.9, 535.8], [941.5, 541.2], [942.4, 543.2], [942.3, 544.2], [941.7, 545.2], [938.4, 547.5], [938, 548.3], [938.6, 549.6], [939.3, 550.3], [942.7, 551.4], [943.6, 551.9], [944.1, 552.8], [944.7, 555.8], [944.7, 581.2], [944.2, 584.8], [944.2, 592.2], [943.8, 595.2], [943.7, 599.2], [943.3, 601.8], [943.4, 604.2], [944.3, 605.5], [950.2, 609.3], [952.8, 610.3], [957.2, 611.6], [965.2, 612.7], [972.8, 612.8], [975.8, 613.2], [1048.2, 613.2], [1050.8, 613.2], [1053.8, 612.8], [1256.2, 612.8], [1259.2, 613.2], [1307.8, 613.2], [1315.8, 612.7], [1318.2, 612.3], [1323.2, 612.2], [1325.8, 611.8], [1329.2, 611.6], [1335.2, 610.2], [1338.2, 608.7], [1341.5, 606.1], [1342.8, 604.2], [1345.3, 599.2], [1347.9, 592.8], [1349.7, 586.2], [1351.1, 579.2], [1351.7, 573.2], [1351.7, 555.2], [1350.5, 546.2], [1349.6, 543.2], [1348.7, 541.8], [1345.2, 538.3], [1338.8, 532.8], [1330.2, 526.6], [1318.2, 519.1], [1314.2, 516.9], [1306.8, 513.3], [1300.8, 509.6], [1289.2, 503.7], [1288.2, 503.3], [1284.2, 503], [1279.2, 501.3], [1276.2, 500], [1270.2, 498.1], [1258.8, 494.9], [1239.2, 490.8], [1232.8, 490.1], [1227.8, 489.3], [1218.2, 488.7], [1215.8, 488.3], [1211.8, 488.2], [1205.8, 487.3], [1199.2, 487.2], [1191.8, 486.3], [1185.8, 486.2], [1176.8, 485.3], [1169.2, 485.2], [1165.8, 484.8], [1163.2, 484.8], [1160.2, 485.2], [1140.8, 485.2], [1137.8, 484.6], [1136.9, 485.3], [1136.5, 487.2], [1135.9, 488.7], [1134.7, 489.9], [1132.2, 490.6], [1126.2, 491.2], [1119.2, 491.2], [1115.8, 490.8], [1110.2, 490.7], [1107.2, 490.3], [1101.8, 490.2], [1093.8, 489.3], [1088.8, 489.2], [1085.2, 488.8], [1061.8, 488.7], [1056.2, 487.8], [1027.2, 487.7], [1024.2, 487.2], [1014.8, 487.2], [1011.2, 487.7], [1000.8, 487.8], [985.2, 489.3], [969.8, 491.3], [956.8, 494.6], [946.2, 497.6], [944.8, 497.6], [941.8, 496.8], [934.8, 498], [933.8, 498.5], [932.1, 500.5], [926.8, 505.2], [923.9, 508.8]],
          [[944.1, 555.2], [943.6, 552.8], [943.1, 552.2], [939.3, 550.9], [938.4, 550.2], [937.6, 548.8], [937.6, 547.8], [937.9, 547.3], [940.7, 545.5], [941.6, 544.7], [942, 543.7], [941.6, 542.2], [937.4, 535.8], [928.2, 523.8], [926.4, 519.8], [924.5, 516.2], [923.5, 512.2], [922.5, 510.5], [919.7, 508.6], [909.8, 499], [898.8, 494.1], [894.8, 492.6], [888.2, 490.8], [875.8, 488.3], [867.8, 487.3], [864.8, 487.2], [856.2, 486.2], [850.8, 486.2], [847.8, 485.8], [842.2, 485.7], [838.8, 485.2], [832.2, 485.2], [828.8, 484.8], [820.8, 484.7], [817.2, 484.2], [797.2, 484.2], [794.2, 484.7], [710.2, 484.8], [699.8, 486.2], [692.8, 486.2], [689.2, 486.7], [681.8, 486.8], [676.2, 487.7], [671.8, 487.8], [665.8, 488.3], [661.8, 488.9], [656.8, 490.2], [649.8, 491.4], [643.8, 493.1], [636.8, 495.6], [629.2, 499.7], [626.2, 501.8], [623.2, 504.2], [618, 509.8], [614.7, 516.2], [613.2, 518.8], [600.6, 535.8], [598.6, 538.8], [595.8, 543.7], [595.4, 545.1], [596.3, 546], [598.6, 547], [599.1, 547.8], [599.1, 549.2], [598.2, 550.4], [596.3, 551], [595.5, 551.5], [594.8, 552.8], [594.8, 563.8], [595.1, 566.2], [594.8, 569.2], [594.8, 572.2], [595.2, 575.2], [595.2, 596.8], [595.7, 599.8], [595.8, 604.2], [596.4, 605.5], [602.8, 609.6], [605.8, 610.7], [614.8, 612.2], [622.8, 612.2], [626.2, 612.7], [637.2, 612.8], [640.8, 613.2], [723.2, 613.2], [726.2, 612.8], [730.2, 612.8], [733.2, 613.2], [737.8, 612.8], [744.2, 612.8], [747.2, 613.2], [759.2, 613.2], [762.8, 612.8], [812.8, 612.8], [815.8, 613.2], [818.2, 613.2], [820.8, 612.9], [822.8, 613], [825.2, 612.8], [828.2, 613.1], [831.2, 612.8], [834.2, 613.2], [843.2, 613], [847.8, 613.2], [908.2, 613.2], [911.2, 612.8], [916.2, 612.7], [919.2, 612.2], [923.8, 612.2], [928.2, 611.6], [932.8, 610.5], [936.2, 609.1], [941.7, 605.5], [942.6, 604.2], [943.2, 599.2], [943.3, 595.2], [943.7, 592.8], [943.8, 584.8], [944.2, 581.2]],
        ] }],
      },
      "Corner L-Shape": {
        light: "/corner-ivory.jpg", dark: "/corner-onyx.jpg", woodTop: 555, floorY: 604,
        view: { x: 20, y: 300, w: 1150, h: 448 },
        parts: [{ key: "cushions", label: "Back cushions", polys: [
          [[124, 385], [384, 370], [410, 482], [190, 497], [158, 462], [132, 428]],
          [[384, 370], [606, 360], [629, 458], [410, 482]],
          [[606, 360], [784, 351], [804, 436], [640, 462], [629, 458]],
        ] }, { key: "seats", label: "Seat cushions", polys: [
          [[192, 510], [410, 492], [500, 490], [512, 520], [510, 560], [495, 575], [230, 600], [215, 590], [205, 560], [195, 535]],
          [[415, 490], [640, 465], [735, 470], [745, 505], [742, 545], [520, 570], [510, 530], [505, 495]],
          [[660, 468], [950, 466], [1000, 477], [1140, 505], [1147, 540], [1140, 560], [960, 577], [750, 555], [740, 520], [705, 492]],
        ] }],
      },
    },
  },
};

export const DESIGN_LIST = Object.entries(DESIGNS).flatMap(([slug, d]) =>
  Object.entries(d.variants).map(([size, v]) => ({ slug, size, name: d.name, line: d.line, photo: v.light })));

/* ================================================================== helpers */

const images = new Map();
function loadImage(src) {
  if (!images.has(src)) {
    images.set(src, new Promise((resolve, reject) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.decoding = "async";
      i.onload = () => resolve(i);
      i.onerror = () => { images.delete(src); reject(new Error(src)); };
      i.src = src;
    }));
  }
  return images.get(src);
}

// draw above the photo's own size on big screens, so the weave stays sharp
const SCALE = typeof window !== "undefined" && window.innerWidth > 1000 ? 1.5 : 1;

const preps = new Map();
function getPrep(v) {
  if (!preps.has(v.light)) {
    preps.set(v.light, Promise.all([loadImage(v.light), loadImage(v.dark)]).then(([l, d]) => prepare(l, d, v, SCALE)));
  }
  return preps.get(v.light);
}

const PLAIN = new Set(["Plain", "Textured"]);
const fabricTileSize = (f, scale = 1) => (f.styles.some((s) => !PLAIN.has(s)) ? 250 : 150) * scale * SCALE;

/** A spread of easy plain fabrics across the colours, as quick picks. */
function useQuickPicks(list, n = 14) {
  return useMemo(() => {
    const out = [];
    const used = new Set();
    const types = ["Boucle", "Velvet", "Chenille", "Weave"];
    const colours = ["WHITE-&-ECRU", "LIGHT-BEIGE", "DARK-BEIGE", "BROWN", "LIGHT-GREY", "DARK-GREY", "BLACK", "BLUE", "GREEN", "YELLOW", "ORANGE", "RED", "PINK", "PURPLE"];
    for (const c of colours) {
      for (const t of types) {
        const f = list.find((x) => x.colors.length === 1 && x.colors[0] === c && x.types.includes(t)
          && (x.styles.includes("Plain") || x.styles.includes("Textured")) && !used.has(x.number));
        if (f) { out.push(f); used.add(f.number); break; }
      }
      if (out.length >= n) break;
    }
    return out;
  }, [list, n]);
}

function FabricStep({ title, value, onChange, picks, allowSame, same, onSame, piece }) {
  const [browse, setBrowse] = useState(false);
  return (
    <section className="dstep">
      <div className="dstep__head">
        <h2 className="h3">{title}</h2>
        <span className="muted small">{same ? "Same as the sofa" : value ? fabricName(value) : "As photographed"}</span>
      </div>
      {allowSame && (
        <div className="chips" style={{ marginBottom: 14 }}>
          <button type="button" className="chip chip--small" aria-pressed={same} onClick={() => onSame(true)}>Same as the sofa</button>
          <button type="button" className="chip chip--small" aria-pressed={!same} onClick={() => onSame(false)}>A different fabric</button>
        </div>
      )}
      {!same && (
        <>
          <div className="dpicks" role="group" aria-label={title}>
            {value && !picks.some((p) => p.number === value.number) && (
              <button type="button" className="dpick" aria-pressed="true" title={fabricName(value)} aria-label={fabricName(value)}><Swatch f={value} w={120} /></button>
            )}
            {picks.map((f) => (
              <button type="button" key={f.number} className="dpick" aria-pressed={value && value.number === f.number}
                title={`${fabricName(f)}, ${f.types.slice(0, 1).map((t) => TYPE_LABEL[t]).join("")}`} aria-label={fabricName(f)} onClick={() => onChange(f)}>
                <Swatch f={f} w={120} />
              </button>
            ))}
          </div>
          <button type="button" className="btn btn--ghost btn--block" style={{ marginTop: 12 }} onClick={() => setBrowse(true)}>Browse all Warde fabrics</button>
        </>
      )}
      {browse && <FabricPicker piece={piece} selected={value && value.number} onClose={() => setBrowse(false)} onPick={(f) => { onChange(f); setBrowse(false); }} />}
    </section>
  );
}

/* ================================================================= gallery */

export function DesignIndex() {
  useTitle("Create your own sofa");
  return (
    <div className="wrap design">
      <header className="design__head">
        <h1 className="h1">Create your own sofa</h1>
        <p className="lead">Start from one of our base sofas, then choose the fabric for each part and the wood for the frame. You'll see your sofa change as you go, and your design comes to us with your quote.</p>
      </header>
      <ul className="dbases">
        {DESIGN_LIST.map((d) => (
          <li key={`${d.slug}-${d.size}`}>
            <Link className="dbase" to={`/design/${d.slug}?size=${encodeURIComponent(d.size)}`}>
              <span className="dbase__pic"><img src={d.photo} alt="" loading="lazy" /></span>
              <span className="dbase__name">{d.name}, {d.size.replace("Seater", "seater")}</span>
              <span className="dbase__line">{d.line}</span>
              <span className="link">Design this sofa</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="design__note" style={{ marginTop: 40 }}>More base sofas are on the way. Want one that isn't here? <Link className="link" to="/contact">Tell us</Link>.</p>
    </div>
  );
}

/* ================================================================ designer */

export default function Design() {
  const { slug = "arc-sofa" } = useParams();
  const [params, setParams] = useSearchParams();
  const spec = DESIGNS[slug];
  useTitle(spec ? `Design your ${spec.name}` : "Design");
  const { list, status } = useFabrics();
  const openQuote = useQuote();
  const picks = useQuickPicks(list);

  const sizes = spec ? Object.keys(spec.variants) : [];
  const asked = params.get("size");
  const size = spec && spec.variants[asked] ? asked : spec ? spec.shown : "";
  const v = spec ? spec.variants[size] : null;
  const setSize = (s) => setParams({ size: s }, { replace: true });

  const [body, setBody] = useState(null);
  const [partFabric, setPartFabric] = useState({}); // part key -> fabric; missing means same as the sofa
  const [wood, setWood] = useState(WOODS[0]);
  const [finish, setFinish] = useState("oil");
  const [prep, setPrep] = useState(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const shown = useRef(null);
  const full = useRef(null);

  // analyse the base photos (cached per base)
  useEffect(() => {
    if (!v) return undefined;
    let alive = true;
    setPrep(null); setBusy(true); setFailed(false);
    getPrep(v).then((p) => { if (alive) setPrep(p); }).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [v]);

  const f = FINISHES.find((x) => x.key === finish) || FINISHES[0];
  const parts = v ? v.parts : [];
  const partKey = parts.map((p) => `${p.key}:${partFabric[p.key] ? partFabric[p.key].number : "-"}`).join("|");

  // repaint whenever a choice changes
  useEffect(() => {
    if (!prep || !v) return undefined;
    let alive = true;
    setBusy(true);
    const partList = parts.map((p) => partFabric[p.key] || null);
    Promise.all([
      body ? loadImage(fabricImg(body, 800)) : null,
      Promise.all(partList.map((pf) => (pf ? loadImage(fabricImg(pf, 800)) : null))),
      loadImage(wood.large),
    ]).then(([bi, pis, wi]) => {
      if (!alive) return;
      const crop = wood.crop ? {
        sx: (wi.naturalWidth / wood.crop.cols) * wood.crop.col, sy: (wi.naturalHeight / wood.crop.rows) * wood.crop.row,
        sw: wi.naturalWidth / wood.crop.cols, sh: wi.naturalHeight / wood.crop.rows,
      } : null;
      const tiles = {
        body: bi ? makeTile(bi, fabricTileSize(body)) : null,
        parts: Object.fromEntries(parts.map((p, k) => [p.key, pis[k] ? makeTile(pis[k], fabricTileSize(partList[k], 0.9)) : null])),
        wood: makeTile(wi, (crop ? 260 : 420) * SCALE, [wood.fix, f.filter].filter(Boolean).join(" ") || undefined, crop),
      };
      const c = full.current || (full.current = document.createElement("canvas"));
      render(c, prep, tiles, { woodVeil: f.veil });
      const out = shown.current;
      if (out) {
        out.width = c.width; out.height = c.height;
        out.getContext("2d").drawImage(c, 0, 0);
      }
      setBusy(false);
    }).catch(() => { if (alive) { setBusy(false); setFailed(true); } });
    return () => { alive = false; };
  }, [prep, body, partKey, wood, f, v]); // eslint-disable-line

  if (!spec) {
    return <div className="wrap" style={{ paddingBlock: 80 }}><p className="empty">This piece can't be designed online yet. <Link className="link" to="/design">See the sofas you can design</Link></p></div>;
  }

  const partText = (p) => (partFabric[p.key] ? fabricName(partFabric[p.key]) : "same as sofa");
  const fabricLine = [body ? `sofa ${fabricName(body)}` : "sofa as photographed", ...parts.map((p) => `${p.label.toLowerCase()} ${partText(p)}`)].join(", ");
  const woodLine = woodName(wood, f);

  const quote = () => {
    let photo;
    try { const c = shown.current;
      const small = document.createElement("canvas");
      small.width = 1200; small.height = Math.round((1200 * c.height) / c.width);
      small.getContext("2d").drawImage(c, 0, 0, small.width, small.height);
      photo = small.toDataURL("image/jpeg", 0.85); } catch (e) { photo = v.light; }
    openQuote({ piece: `${spec.name}, own design`, size, fabric: fabricLine, wood: woodLine, photo });
  };
  const save = () => {
    try {
      shown.current.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `IDEA ${spec.name} ${size} design.jpg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, "image/jpeg", 0.9);
    } catch (e) { /* picture could not be exported */ }
  };

  return (
    <div className="wrap design">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/design">Create your own</Link><span aria-hidden="true">/</span>
        <span>{spec.name}</span>
      </nav>
      <header className="design__head">
        <h1 className="h1">Design your {spec.name}</h1>
        <p className="lead">Choose the fabric for each part, then the wood for the base. The picture changes as you go.</p>
      </header>

      <div className="design__grid">
        <div className="design__stage">
          <div className={`design__pic${busy ? " is-busy" : ""}`} style={{ aspectRatio: `${v.view.w} / ${v.view.h}` }}>
            {!prep && !failed && <img src={v.light} alt="" />}
            <canvas ref={shown} role="img" aria-label={`${spec.name} ${size}: ${fabricLine}, ${woodLine}`} hidden={!prep} />
            {failed && <p className="design__fail">The preview couldn't load. You can still choose and send your design below.</p>}
          </div>
          <dl className="design__sum">
            <div><dt>Sofa</dt><dd>{body ? fabricName(body) : "As photographed"}</dd></div>
            {parts.map((p) => <div key={p.key}><dt>{p.label}</dt><dd>{partFabric[p.key] ? fabricName(partFabric[p.key]) : "Same as the sofa"}</dd></div>)}
            <div><dt>Wood</dt><dd>{woodLine}</dd></div>
            <div><dt>Size</dt><dd>{size}</dd></div>
          </dl>
          <p className="design__note">Colour and pattern scale are close but not exact, so we'll show you the real fabric and wood samples before we build.</p>
        </div>

        <div className="design__steps">
          <section className="dstep">
            <div className="dstep__head"><h2 className="h3">Size</h2></div>
            <div className="chips">
              {sizes.map((s) => <button key={s} type="button" className="chip" aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>)}
            </div>
          </section>

          <FabricStep title="Sofa fabric" value={body} onChange={setBody} picks={picks} piece={spec.name} />
          {parts.map((p) => (
            <FabricStep key={p.key} title={`${p.label} fabric`} value={partFabric[p.key] || null} picks={picks} piece={`${spec.name} ${p.label.toLowerCase()}`}
              onChange={(fab) => setPartFabric((s) => ({ ...s, [p.key]: fab }))}
              allowSame same={!partFabric[p.key]}
              onSame={(isSame) => setPartFabric((s) => {
                const next = { ...s };
                if (isSame) delete next[p.key];
                else next[p.key] = picks[picks.length - 3] || picks[0];
                return next;
              })} />
          ))}

          <section className="dstep">
            <div className="dstep__head"><h2 className="h3">Wood</h2><span className="muted small">{woodLine}</span></div>
            <div className="dwoods" role="group" aria-label="Wood">
              {WOODS.map((w) => (
                <button key={w.key} type="button" className="dwood" aria-pressed={wood.key === w.key} onClick={() => setWood(w)} title={w.name}>
                  <WoodPhoto w={w} finish={finish} />
                  <span>{w.name}</span>
                </button>
              ))}
            </div>
            <span className="option__label" style={{ marginTop: 18 }}>Finish</span>
            <div className="chips">
              {FINISHES.map((x) => <button key={x.key} type="button" className="chip chip--small" aria-pressed={finish === x.key} onClick={() => setFinish(x.key)}>{x.name}</button>)}
            </div>
          </section>

          <div className="design__cta">
            <button className="btn btn--block" onClick={quote}>Request a quote for this design</button>
            {prep && !failed && <button className="btn btn--ghost btn--block" onClick={save}>Save the picture</button>}
            {status === "error" && <p className="small muted">The fabric library is offline right now; you can still choose the wood and send your design.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
