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
        // contours follow the real cushion edges; back pillows first, front ones over them, then the seats they sit on
        parts: [{ key: "pillows", label: "Scatter pillows", over: 5, angles: [-9, 9, -9, 9], polys: [
          [[210.4, 316.9], [212.4, 315.4], [215.7, 314.2], [225.3, 314.1], [232.5, 315.6], [236.8, 317.4], [241.4, 317.6], [245.3, 318.4], [256.8, 319.1], [260.5, 319.8], [264, 320.1], [271.3, 321.4], [275.9, 322.8], [284.4, 323], [289.8, 324.5], [303.2, 324.5], [301.8, 325.1], [303.3, 323.5], [307.4, 322.6], [327.9, 322.5], [330.3, 322.2], [333.2, 321.3], [335.5, 321], [361.1, 321], [362.7, 325], [363.6, 326.5], [368.6, 342.5], [371.9, 352], [372.3, 355], [374.1, 359], [374.8, 362.5], [376.8, 368], [377.8, 374], [383.8, 393.5], [386.2, 397.5], [386.5, 399], [386.6, 403.5], [388.3, 409.5], [389.1, 416], [390.2, 420], [391.3, 427.5], [392.9, 434], [395, 437.5], [395.6, 439], [396, 442], [396.1, 455], [396.9, 459], [397.1, 464.5], [398.2, 467.5], [398.5, 469], [398.4, 479.5], [397, 486], [396.4, 487.2], [395.8, 487.7], [394.5, 488], [370.5, 488], [365.5, 489], [339.5, 489], [330.5, 489.9], [325.5, 490.1], [322, 491.7], [320.5, 492], [307, 492.1], [299, 493.2], [289.5, 494.9], [286.5, 495.7], [283, 497.3], [277.5, 497.6], [274, 498.8], [271.5, 499.1], [268, 499.9], [257.5, 503.6], [256.1, 503.6], [255.3, 503.2], [253, 500], [252.5, 498], [253, 492], [253, 481.5], [253.4, 479.5], [254.6, 476.5], [255.6, 475.2], [258, 473.3], [258.6, 472.1], [258.7, 471.3], [255.6, 464.1], [254.9, 463.2], [252.8, 462], [252.1, 460.9], [251.9, 457], [251.1, 452], [251, 449.5], [251.5, 445], [251.1, 439], [252.4, 432.5], [252.3, 430.5], [251.6, 429.1], [250.4, 428], [247, 427.2], [246.2, 426.7], [245.5, 425.9], [244.6, 424], [244.2, 422.5], [243.7, 417.5], [241.8, 414], [240.2, 408], [239.8, 404.5], [238.7, 398.5], [236.3, 395.4], [235.6, 394], [233.8, 387], [232.5, 383], [228.8, 375.5], [228.7, 372], [228.4, 370.5], [224.3, 358], [223.7, 355], [217.1, 348.2], [213.6, 338.3], [212.9, 337], [210.9, 334.5], [209.6, 331.6], [209.3, 326.9], [208.6, 322.8], [209, 319.5]],
          [[1166.5, 327], [1168.3, 323], [1174.4, 323], [1174.5, 322.9], [1177.5, 321.7], [1182.5, 321.5], [1186.7, 321.6], [1190.1, 322], [1203.1, 322], [1205.6, 322.5], [1207.5, 323.4], [1207.6, 323.5], [1213.1, 323.5], [1214.7, 322.8], [1217, 322.5], [1231.5, 322.5], [1236.1, 322.7], [1239.5, 323.9], [1240, 324], [1261.4, 324], [1270.8, 323.1], [1278.3, 323], [1285, 322.4], [1289.2, 321.5], [1295.2, 321.4], [1298.5, 320.6], [1302, 320.4], [1305.5, 319.6], [1308.8, 319.4], [1320.5, 316.5], [1327.4, 316.6], [1330.5, 318], [1332.6, 320.4], [1333.5, 323.8], [1333.5, 331.1], [1332.9, 334.6], [1327.8, 349.3], [1320.4, 357.5], [1318, 364.5], [1314.9, 372], [1314.9, 376], [1314.2, 378.5], [1312.8, 381], [1309.5, 385], [1307.7, 392], [1305.4, 397], [1304.5, 400], [1302.7, 403.5], [1300.3, 409.5], [1298, 421.5], [1295.8, 428.5], [1295.9, 432.5], [1295.4, 435], [1293.2, 440.5], [1291.5, 442.3], [1289, 443.9], [1287.7, 445.1], [1287, 446], [1286.3, 448], [1286, 450.5], [1286.1, 454.5], [1287.3, 459.5], [1288.1, 466.5], [1288.8, 469], [1288.9, 471], [1288.5, 473], [1287.4, 474.1], [1286.6, 474.4], [1284.9, 473.9], [1284.6, 474.3], [1284.7, 475.5], [1285.9, 481.5], [1285.8, 483.5], [1285, 487], [1285, 491], [1285.4, 493], [1286.7, 495.5], [1286.9, 497], [1286.6, 499], [1285.3, 501.5], [1284.3, 502.8], [1283.5, 503.5], [1281.5, 504], [1278.5, 503.8], [1277.5, 503.5], [1274.5, 501.5], [1273.5, 501.1], [1267.5, 500.8], [1256.5, 498.2], [1241.5, 495.1], [1237, 494.9], [1222.5, 493.1], [1219, 492.9], [1214, 492.3], [1210.5, 490.5], [1208.5, 490], [1173, 490], [1167.5, 488.5], [1157.5, 488.5], [1153, 488], [1140, 488], [1136.6, 487.5], [1135.8, 487.2], [1135.3, 486.7], [1134.8, 483], [1133.6, 479], [1133.2, 473], [1134, 462.5], [1134.1, 449.5], [1134.8, 445.5], [1135.1, 442], [1136.3, 438.5], [1136.6, 434.5], [1137.4, 431], [1137.6, 419], [1139.4, 414.5], [1140.8, 409.5], [1141.8, 403.5], [1144.2, 396.5], [1144.7, 391.5], [1146.2, 384.5], [1149.6, 371.5], [1150.3, 369.5], [1154.6, 361.5], [1154.8, 360.5], [1154.6, 356], [1157.2, 345.5], [1159, 340.5], [1162.1, 333], [1164.9, 328.5]],
          [[361.1, 313.3], [363.8, 311], [368, 309.6], [379.9, 310.6], [392.7, 312.6], [396.7, 313.9], [402.2, 314.4], [410.1, 316.5], [414.4, 316.6], [418.3, 317.4], [423.9, 317.5], [427.9, 318.4], [434.2, 318.7], [438.2, 320.4], [438.7, 320.5], [439.7, 320.5], [441.2, 319.8], [443.5, 319.5], [468.1, 319.5], [473.1, 320.5], [493.9, 320.5], [500.2, 319.6], [509.6, 319.3], [512.9, 318.2], [530.9, 315.4], [539, 313.6], [544.1, 313.5], [546.6, 314], [548.8, 315.2], [551, 317.8], [553.1, 322.7], [551.8, 326.6], [552.6, 328], [553, 330], [553.1, 336], [553.7, 339], [554.7, 342.5], [556.8, 347.5], [557.3, 350.5], [559.2, 356.5], [559.8, 360], [561.7, 363.5], [562.1, 369], [564.2, 376.5], [565.4, 383], [571.2, 397.5], [571.7, 402], [572.8, 406], [573.2, 411], [575, 414.5], [577, 421.5], [579.2, 425.5], [580, 430], [581.2, 434], [582.7, 437.5], [583.2, 440.5], [585.3, 448], [588.5, 455.5], [590.9, 463], [592.7, 466.5], [593.3, 470.5], [595.5, 477], [598.8, 485], [600.7, 488.5], [600.9, 490], [600.8, 492], [598.9, 495.5], [597.9, 498], [597.3, 498.3], [596.4, 498.2], [594, 497.3], [593, 497.2], [589, 497.7], [580.5, 497.3], [574, 495.7], [559.5, 493.3], [555.5, 492], [538.5, 492], [534, 491.5], [525.5, 491.5], [521, 490.5], [516.5, 490.4], [513, 490], [484.5, 490], [479.5, 491], [451, 491], [446.5, 491.5], [431, 491.5], [426.5, 492], [418, 492], [405, 493], [400.5, 493], [398.6, 492.5], [397.9, 491.8], [397.5, 491], [396.8, 488], [397, 481], [398.4, 473.5], [398.5, 466], [398.1, 462.5], [397.8, 456], [396.5, 452.5], [396.1, 450.5], [396, 441], [395.7, 438.5], [393.8, 433], [392.2, 424.5], [391.7, 419], [390.4, 415], [389.7, 411.5], [388.2, 407.5], [387.1, 400.5], [385.3, 394], [384.7, 390.5], [382.7, 386.5], [375.8, 362.5], [372.3, 355], [372.4, 352], [372.2, 350], [368.8, 338], [364.9, 326.5], [359.7, 319.2], [359.7, 316.2]],
          [[982.5, 316.5], [985.2, 315.1], [987.4, 314.6], [993.4, 314.6], [1002.3, 316.3], [1005.4, 317.4], [1008.3, 318.9], [1007.9, 318.7], [1013.5, 318.5], [1036.1, 318.5], [1040.6, 319], [1052.6, 319], [1055.5, 319.3], [1062.6, 319], [1067.1, 319.5], [1084.6, 319.5], [1089.1, 320], [1103.8, 320], [1109.2, 319.1], [1116.8, 319], [1122.5, 318.3], [1125, 317.7], [1128.8, 317.4], [1134.9, 315.7], [1140.9, 315.4], [1158.4, 311.6], [1162.4, 311.6], [1164.9, 312.6], [1166.8, 314.1], [1168.2, 316.2], [1169, 319.3], [1168.9, 323.8], [1164.8, 328], [1162.1, 337], [1159.8, 342.5], [1157.4, 350.5], [1155.4, 354], [1155.1, 355], [1154.7, 357.5], [1154.8, 361], [1154.6, 362], [1154, 363.5], [1152, 366.5], [1151.5, 368], [1147.8, 383], [1147.1, 387.5], [1146, 392], [1143.1, 400.5], [1141.7, 410.5], [1140.6, 414.5], [1139.1, 418.5], [1138.4, 424.5], [1137.6, 429.5], [1136.4, 442.5], [1135.6, 448], [1135.4, 453], [1134.6, 459.5], [1133.9, 469.5], [1133, 474.5], [1133, 480.5], [1133.3, 482.5], [1134.7, 485.5], [1138, 488.6], [1138.3, 490.4], [1137.7, 491.5], [1136.5, 491.9], [1130.5, 492.5], [1090.5, 492.5], [1086, 492], [1059, 492], [1053.5, 490.5], [1027.5, 490.5], [1024, 490.1], [998.5, 490], [994.5, 490.6], [991, 491.4], [984.5, 491.5], [977.5, 492.1], [970, 493.3], [960, 495.7], [947, 500.2], [945, 500.7], [943, 500.3], [941, 499.6], [935.7, 495.8], [934.8, 494.5], [934.2, 492.5], [934, 490.5], [934.4, 488.5], [935.7, 485], [939.5, 476.5], [941.7, 472.5], [942.1, 468], [942.5, 466], [945.3, 457.5], [948.2, 447], [950.7, 442.5], [951.2, 438], [954.5, 429], [955.4, 423.5], [957.4, 417.5], [960.2, 412.5], [960.6, 407.5], [961, 405.5], [961.9, 403.5], [964.2, 400.5], [964.8, 399], [965.1, 391], [966.8, 387], [967.2, 383], [968.3, 375.5], [972.2, 362], [974.1, 351.5], [977.7, 338], [979.2, 333.5], [981, 330], [980.3, 319.4]],
        ] }, { key: "seats", label: "Seat cushions", z: 1, polys: [
          [[188.2, 581.5], [187.9, 576], [187.1, 572], [187, 551], [188.1, 546.1], [189.1, 544.3], [193, 540.5], [202, 532.8], [210.5, 526.9], [216, 523.6], [221.5, 520.8], [225, 518.5], [231, 516.3], [240, 512], [260, 504.5], [270, 501.2], [273.5, 499.2], [280, 498.8], [297.5, 495.5], [301, 494.1], [309.5, 493.9], [328.5, 491.9], [332, 490.8], [333.5, 490.5], [346.5, 490.5], [352, 489], [380.5, 489], [384.5, 488.1], [388.5, 488], [395.4, 488.1], [396.1, 488.5], [396.7, 489.1], [398.2, 492], [399.5, 492.6], [402, 493], [429, 493], [434.5, 491.5], [454.5, 491.5], [458, 491.1], [487.5, 491], [491.5, 490.1], [495.5, 490], [532, 490], [537.5, 491.5], [547.5, 491.5], [552, 492], [565.5, 492.1], [575.5, 494], [577, 494.5], [580, 496.5], [581, 496.8], [585.5, 497.1], [589, 497.7], [594, 497.2], [596.5, 498], [605.5, 504.5], [610.4, 509.5], [613.1, 513], [615.5, 515], [615.9, 516.1], [615.6, 518], [614.5, 520], [609.9, 526], [604.1, 532], [601.8, 536.5], [597.2, 542.5], [596.8, 543.5], [596.2, 546.5], [595.2, 549], [594.7, 551.8], [593.1, 554.1], [592.5, 562], [592.5, 594], [593, 598.5], [592.6, 601.5], [591.8, 603], [590.5, 604.4], [586.5, 607.5], [582, 609.6], [578, 610.4], [569.5, 611.4], [565.5, 611.6], [562.5, 612.7], [561, 613], [508, 613], [504.5, 612.6], [408.5, 612.5], [404.5, 612.6], [401, 613], [395, 613], [391.5, 612.6], [239.5, 612.5], [235, 612], [211.5, 611.9], [209.5, 611.4], [206.5, 609.8], [202, 609.3], [201, 609], [199, 607.5], [195.7, 604], [193.2, 599.5], [191.8, 596], [189.2, 587]],
          [[925.2, 513.5], [925.7, 512], [926.8, 510], [929.5, 507], [935, 502.3], [938, 500.4], [939.5, 499.8], [941, 499.8], [944.5, 500.8], [946.5, 500.8], [950.5, 499.5], [956.5, 498.8], [969, 495.7], [977, 494.2], [980, 493.9], [983, 493.1], [990.5, 492.9], [1000, 492], [1006, 492], [1010.5, 491.5], [1022.5, 491.5], [1027, 491], [1052.5, 491], [1056.5, 491.1], [1060.5, 492], [1089, 492], [1093.5, 492.5], [1100.5, 492.6], [1104, 493], [1136.5, 493], [1143.5, 492.3], [1150, 491], [1151.4, 490.5], [1153.6, 488.8], [1155, 488.5], [1159.5, 488.5], [1164, 488], [1178, 488], [1188.5, 488.6], [1195.5, 489.4], [1200.5, 489.6], [1203.5, 489.9], [1213, 490.1], [1219.5, 490.9], [1225, 491.2], [1231, 492.1], [1234, 493.2], [1235.5, 493.5], [1239.5, 493.5], [1246.5, 494.1], [1256.5, 496.2], [1266.5, 498.7], [1269, 499.6], [1272.5, 501.7], [1276.5, 502.1], [1278, 502.5], [1292, 507.4], [1298.5, 510.4], [1302, 512.5], [1306, 513.9], [1318.5, 520.1], [1321, 521.6], [1325, 524.5], [1327.5, 525.6], [1329.5, 526.8], [1336, 531.6], [1346.4, 542], [1348.3, 544.5], [1349.2, 546.5], [1350, 554], [1350, 574], [1349, 578.5], [1348.8, 586], [1347.3, 592], [1345.1, 597.5], [1342.6, 601.5], [1341, 603.5], [1339.5, 604.8], [1336, 607.2], [1332, 609.5], [1331, 609.8], [1316, 610.6], [1307, 611.9], [1150.5, 612], [1147.5, 612.2], [1144.5, 612], [960.5, 611.9], [955, 610.9], [953, 609.8], [946.5, 605], [945.1, 603.5], [944.3, 602], [944, 599], [944.5, 594.5], [944.5, 587], [944.9, 583.5], [945, 555.5], [944.5, 551], [944.6, 549.5], [945.5, 547], [945.4, 546], [941.2, 540], [937.3, 536.5], [929.2, 526], [926.5, 522], [925.5, 520], [925.6, 517], [925.1, 514.5]],
          [[595.1, 549.5], [596.2, 546.5], [596.6, 543.5], [597.2, 541.5], [598.5, 539], [601.2, 535], [603.6, 532], [611.3, 524], [612.2, 522.5], [613.1, 519.5], [614.6, 517.5], [626, 506.1], [630, 502.9], [638, 498.7], [648, 495.2], [656, 493.3], [662.5, 492.2], [672, 491.1], [675.5, 490.9], [682, 490.1], [688.5, 490], [693, 489.5], [698, 489.4], [703.5, 488.9], [707.5, 488], [794, 488], [799, 487], [826, 487], [831.5, 488.5], [844.5, 488.5], [849, 489], [862.5, 489], [873, 490.1], [876, 491], [880, 492.7], [887.5, 493.1], [894, 495.1], [899, 497.1], [903, 500], [906, 500.8], [907.5, 501.6], [917.5, 511.5], [919.7, 514], [921.7, 517], [926.1, 524.5], [928.1, 527], [931.9, 531], [934.1, 534.5], [939.8, 542], [940.3, 543.5], [940, 546], [940.3, 547], [942, 549.5], [942.5, 551.5], [942.5, 574], [942.1, 577.5], [941.9, 582], [941, 586.5], [940.8, 600.9], [939.8, 602.6], [936, 606.2], [933.5, 607.8], [931, 608.8], [925, 610.3], [917, 610.6], [912.5, 611.8], [911, 612], [782.5, 612], [778, 612.5], [626, 612.5], [621.5, 612], [614.5, 611.9], [607, 610.7], [605, 609.8], [601, 606.8], [599, 605], [597.7, 603.5], [596.8, 601.5], [596.5, 599.5], [596.5, 576.5], [595.5, 567.5], [595.5, 554.5], [595.1, 551]],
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
