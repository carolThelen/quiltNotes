/* QuiltNotes shared unit calculators and renderers v=6 */
(function (global) {
  "use strict";

  const Q = global.QuiltNotesUnits = global.QuiltNotesUnits || {};
  const ROTARY_RULER_URL = "https://shrsl.com/3n5ce";
  const HST_VIDEO_URL = "https://youtu.be/g5A9JZ4_Ux0";
  const TRI_RECS_RULER_URL = "https://shrsl.com/4k6t5";

  const FLYING_GEESE_SIZES = {
    "0.5": [1.375, 2.25, '1/2" x 1"'], "1": [1.875, 3.25, '1" x 2"'],
    "1.25": [2.125, 3.75, '1-1/4" x 2-1/2"'], "1.5": [2.375, 4.25, '1-1/2" x 3"'],
    "2": [2.875, 5.25, '2" x 4"'], "2.25": [3.125, 5.75, '2-1/4" x 4-1/2"'],
    "2.5": [3.375, 6.25, '2-1/2" x 5"'], "3": [3.875, 7.25, '3" x 6"'],
    "3.5": [4.375, 8.25, '3-1/2" x 7"'], "4": [4.875, 7.25, '4" x 8"'],
    "4.5": [5.375, 10.25, '4-1/2" x 9"'], "5": [5.875, 11.25, '5" x 10"'],
    "6": [6.875, 13.25, '6" x 12"']
  };

  const TRIANGLE_IN_SQUARE_SIZES = {
    "1": [1.5, '1-1/2"', 25, 22, 2], "1.5": [2, '2"', 25, 22, 2],
    "2": [2.5, '2-1/2"', 20, 16, 3], "2.5": [3, '3"', 20, 16, 3],
    "3": [3.5, '3-1/2"', 16, 14, 4], "3.5": [4, '4"', 16, 14, 4],
    "4": [4.5, '4-1/2"', 13, 12, 5], "4.5": [5, '5"', 13, 12, 5],
    "5": [5.5, '5-1/2"', 10, 10, 6], "5.5": [6, '6"', 10, 10, 6],
    "6": [6.5, '6-1/2"', 9, 8, 7]
  };

  const SQUARE_ON_POINT_SIZES = {
    "1": [1.25, 1.75, 0, 0, 0], "1.5": [1.75, 2, 0, 0, 0],
    "2": [2, 2.25, 2, 1, 1], "2.5": [2.5, 2.5, 2.5, 0, 1],
    "3": [2.75, 2.75, 3, 1, 1], "3.5": [3.25, 3, 0, 0, 0],
    "4": [3.5, 3.25, 4, 1, 1], "4.5": [3.75, 3.5, 4.5, 0, 0],
    "5": [4.25, 3.75, 5, 0, 1], "5.5": [4.5, 4, 0, 0, 0],
    "6": [5, 4.25, 6, 0, 1], "6.5": [5.25, 4.5, 0, 0, 0],
    "7": [5.5, 4.75, 0, 0, 1], "7.5": [6, 5, 0, 0, 0],
    "8": [6.25, 5.25, 8, 0, 0], "8.5": [6.75, 5.5, 0, 0, 0],
    "9": [7, 5.75, 0, 0, 0], "10": [7.75, 6.25, 0, 0, 0],
    "11": [8.5, 6.75, 0, 0, 0], "12": [9.25, 7.25, 0, 0, 0]
  };

  const HRT_DIES = {
    "2": 55242, "2.5": 55583, "3": 55752, "4": 55754,
    "4.5": 55756, "5": 55821, "6": 55817, "8": 55662
  };

  function n(value, name) {
    const result = Number(value);
    if (!Number.isFinite(result) || result <= 0) {
      throw new Error(name + " must be a positive number.");
    }
    return result;
  }

  function text(value, fallback) {
    return value === null || value === undefined || String(value).trim() === ""
      ? fallback : String(value);
  }

  function round2(value) { return Math.round((Number(value) + Number.EPSILON) * 100) / 100; }
  function nearlyEqual(a, b) { return Math.abs(Number(a) - Number(b)) < 0.000001; }
  function formatSize(value) { return parseFloat(Number(value).toFixed(3)).toString(); }
  function plural(number, singular, pluralForm) { return Number(number) === 1 ? singular : pluralForm; }
  function escapeHtml(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function fabric(numNeeded, width, length, usableWidth) {
    const strips = Math.ceil((n(numNeeded, "quantity") * n(width, "width")) / (usableWidth || 42));
    const inches = Math.ceil(strips * n(length, "length"));
    return { strips: strips, inches: inches, yards: round2(inches / 36) };
  }

  function getAccuQuilt() { return global.ACCUQUILT || {}; }

  function findDies(shape, size) {
    const list = getAccuQuilt()[shape];
    if (!Array.isArray(list)) return [];
    return list.filter(function (die) {
      return die && nearlyEqual(Number(die.size), Number(size));
    });
  }

  function findDieByNumber(number) {
    const aq = getAccuQuilt();
    const found = [];
    Object.keys(aq).forEach(function (key) {
      if (!Array.isArray(aq[key])) return;
      aq[key].forEach(function (die) {
        if (die && Number(die.number) === Number(number)) found.push(die);
      });
    });
    return found;
  }

  function renderDies(dies, noResultsMessage) {
    if (!Array.isArray(dies) || dies.length === 0) {
      return "<p>" + escapeHtml(noResultsMessage || "No dies found for this size.") + "</p>";
    }
    const links = dies.map(function (die) {
      if (!die) return "";
      const label = escapeHtml(die.number) + " - " + escapeHtml(die.name || "AccuQuilt Die");
      return die.url
        ? '<a href="' + escapeHtml(die.url) + '" target="_blank" rel="noopener noreferrer">' + label + "</a><br>"
        : label + "<br>";
    }).join("");
    return links ? "<p>" + links + "</p>" : "<p>" + escapeHtml(noResultsMessage || "No dies found for this size.") + "</p>";
  }

  Q.square = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const finishedSize = n(options.finishedSize, "finishedSize");
    return {
      type: "square", quantity: quantity, finishedSize: finishedSize,
      cutSize: finishedSize + 0.5, patch: text(options.patch, ""),
      fabricName: text(options.fabric, "Fabric"),
      fabric: fabric(quantity, finishedSize + 1, finishedSize + 1),
      dies: findDies(101, finishedSize)
    };
  };

  Q.renderSquare = function (u) {
    return '<p class="w3-center"><b>Patch ' + escapeHtml(u.patch) + ' - ' + escapeHtml(u.fabricName) + ' Square - ' + u.quantity + ' @ ' + formatSize(u.finishedSize) + '&quot; Finished</b></p>' +
      '<p><b>' + escapeHtml(u.fabricName) + ' Fabric:</b> ' + u.fabric.inches + ' inches or ' + u.fabric.yards + ' yards.</p>' +
      '<ol><li>Cut ' + u.fabric.strips + ' ' + plural(u.fabric.strips, "strip", "strips") + ' @ ' + formatSize(u.cutSize) + '&quot; x WOF.</li><li>Sub cut ' + u.quantity + ' ' + plural(u.quantity, "square", "squares") + '.</li></ol>' +
      '<p><b>Rotary Cutting Tools</b><br><a href="' + ROTARY_RULER_URL + '" target="_blank" rel="noopener noreferrer">Creative Grids Stripology Ruler</a></p>' +
      '<p><b>AccuQuilt Dies</b></p>' + renderDies(u.dies);
  };

  Q.rectangle = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const finishedWidth = n(options.finishedWidth, "finishedWidth");
    const finishedLength = n(options.finishedLength, "finishedLength");
    return {
      type: "rectangle", quantity: quantity, finishedWidth: finishedWidth,
      finishedLength: finishedLength, cutWidth: finishedWidth + 0.5,
      cutLength: finishedLength + 0.5, patch: text(options.patch, ""),
      fabricName: text(options.fabric, "Fabric"),
      fabric: fabric(quantity, finishedWidth + 0.75, finishedLength + 0.75),
      dies: nearlyEqual(finishedLength, finishedWidth * 2) ? findDies(102, finishedWidth) : []
    };
  };

  Q.renderRectangle = function (u) {
    return '<p class="w3-center"><b>Patch ' + escapeHtml(u.patch) + ' - ' + escapeHtml(u.fabricName) + ' Rectangle - ' + u.quantity + ' @ ' + formatSize(u.finishedWidth) + '&quot; x ' + formatSize(u.finishedLength) + '&quot; Finished</b></p>' +
      '<p><b>' + escapeHtml(u.fabricName) + ' Fabric:</b> ' + u.fabric.inches + ' inches or ' + u.fabric.yards + ' yards.</p>' +
      '<ol><li>Cut ' + u.fabric.strips + ' ' + plural(u.fabric.strips, "strip", "strips") + ' @ ' + formatSize(u.cutLength) + '&quot; x WOF.</li><li>Sub cut ' + u.quantity + ' rectangles @ ' + formatSize(u.cutWidth) + '&quot; x ' + formatSize(u.cutLength) + '&quot;.</li></ol>' +
      '<p><b>Rotary Cutting Tools</b><br><a href="' + ROTARY_RULER_URL + '" target="_blank" rel="noopener noreferrer">Creative Grids Stripology Ruler</a></p>' +
      '<p><b>AccuQuilt Dies</b></p>' + renderDies(u.dies);
  };

  Q.halfSquareTriangle = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const numSquares = n(options.numSquares, "numSquares");
    const finishedSize = n(options.finishedSize, "finishedSize");
    const calcSize = finishedSize + 1.25;
    const strips = Math.ceil((numSquares * calcSize) / 40);
    const inches = Math.ceil(strips * calcSize);
    return {
      type: "halfSquareTriangle", quantity: quantity, numSquares: numSquares,
      finishedSize: finishedSize, cutSize: finishedSize + 0.875,
      strips: strips, inches: inches, yards: round2(inches / 36),
      unit: text(options.unit, ""), lightFabric: text(options.lightFabric, "Light"),
      darkFabric: text(options.darkFabric, "Dark"), dies: findDies(103, finishedSize)
    };
  };

  Q.renderHalfSquareTriangle = function (u) {
    return '<p class="w3-center"><b>Unit ' + escapeHtml(u.unit) + ' - Half Square Triangle Unit - ' + u.quantity + ' @ ' + formatSize(u.finishedSize) + '&quot; Finished</b></p>' +
      '<p><b>' + escapeHtml(u.lightFabric) + ' Fabric:</b> ' + u.inches + ' inches or ' + u.yards + ' yards.</p>' +
      '<p><b>' + escapeHtml(u.darkFabric) + ' Fabric:</b> Same as ' + escapeHtml(u.lightFabric) + ' Fabric.</p>' +
      '<ol><li>Use any method to cut and piece the HST units: Two At A Time, Eight At A Time, papers, AccuQuilt, etc.</li><li>For a video tutorial: <a href="' + HST_VIDEO_URL + '" target="_blank" rel="noopener noreferrer"><mark>HALF SQUARE TRIANGLES AND FLYING GEESE</mark></a></li><li>The method used determines the size and number of strips.</li></ol>' +
      '<p><b>Rotary Cutting Tools</b><br><a href="' + ROTARY_RULER_URL + '" target="_blank" rel="noopener noreferrer">Creative Grids Stripology Ruler</a><br><a href="https://shrsl.com/4awgv" target="_blank" rel="noopener noreferrer">Triangles On A Roll</a></p>' +
      '<p><b>AccuQuilt Dies</b></p>' + renderDies(u.dies);
  };

  Q.hstPatches = function (options) {
    options = options || {};
    const numSquares = n(options.numSquares, "numSquares");
    const quantity = n(options.quantity, "quantity");
    const finishedSize = n(options.finishedSize, "finishedSize");
    const calcSize = finishedSize + 1.25;
    const strips = Math.ceil((numSquares * calcSize) / 40);
    const inches = Math.ceil(strips * calcSize);
    return {
      type: "hstPatches", quantity: quantity, numSquares: numSquares,
      finishedSize: finishedSize, cutSize: finishedSize + 0.875,
      strips: strips, inches: inches, yards: round2(inches / 36),
      patch: text(options.patch, ""), fabricName: text(options.fabric, "Fabric"),
      dies: findDies(103, finishedSize)
    };
  };

  Q.renderHstPatches = function (u) {
    return '<p class="w3-center"><b>Patch ' + escapeHtml(u.patch) + ' - Half Square Triangle Patches - ' + u.quantity + ' @ ' + formatSize(u.finishedSize) + '&quot; Finished</b></p>' +
      '<p><b>' + escapeHtml(u.fabricName) + ' Fabric:</b> ' + u.inches + ' inches or ' + u.yards + ' yards.</p>' +
      '<p><b>For Rotary Cutting:</b></p><ol><li>Cut ' + u.strips + ' ' + plural(u.strips, "strip", "strips") + ' @ ' + formatSize(u.cutSize) + '&quot; x WOF.</li><li>Sub cut ' + u.numSquares + ' squares.</li><li>Cut each square in half once diagonally to make ' + u.quantity + ' HST patches.</li></ol>' +
      '<p><b>For AccuQuilt:</b> Choose a die below and cut ' + u.quantity + ' HST patches.</p>' +
      '<p><b>Rotary Cutting Tools</b><br><a href="' + ROTARY_RULER_URL + '" target="_blank" rel="noopener noreferrer">Creative Grids Stripology Ruler</a></p>' +
      '<p><b>AccuQuilt Dies</b></p>' + renderDies(u.dies);
  };

  Q.halfRectangleTriangle = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const finishedWidth = n(options.finishedWidth, "finishedWidth");
    const finishedLength = n(options.finishedLength, "finishedLength");
    const rotaryStrip = finishedLength + 0.5;
    const accuStrip = finishedLength + 1;
    const dieNumber = HRT_DIES[String(finishedLength)] || null;
    return {
      type: "halfRectangleTriangle", quantity: quantity,
      finishedWidth: finishedWidth, finishedLength: finishedLength,
      unit: text(options.unit, ""), rotaryStrip: rotaryStrip, accuStrip: accuStrip,
      fabric: fabric(quantity, finishedWidth, accuStrip), dieNumber: dieNumber,
      dies: dieNumber ? findDieByNumber(dieNumber) : []
    };
  };

  Q.renderHalfRectangleTriangle = function (u) {
    return '<p class="w3-center"><b>Unit ' + escapeHtml(u.unit) + ' - Half Rectangle Triangles - ' + u.quantity + ' @ ' + formatSize(u.finishedWidth) + '&quot; x ' + formatSize(u.finishedLength) + '&quot; Finished</b></p>' +
      '<div class="w3-container"><div class="w3-half"><p><b>To cut rectangles:</b></p><ol><li>Right-facing triangles, place fabric right sides up and cut.</li><li>Left-facing triangles, place fabric right sides down and cut.</li><li>Left-right pairs, place fabric right sides together and cut.</li></ol></div><div class="w3-half"><p class="w3-center"><img src="https://cdn.jsdelivr.net/gh/CarolThelen/quiltNotes@main/images/115-HRT-Cut.jpg" style="width:50%" alt="Half rectangle triangle cutting orientation"></p></div></div>' +
      '<p><b>Fabric 1:</b> ' + u.fabric.inches + ' inches or ' + u.fabric.yards + ' yards.</p>' +
      '<p>Cut ' + u.fabric.strips + ' strips @ ' + formatSize(u.rotaryStrip) + '&quot; x WOF for Rotary Cutting.<br><b><i>OR</i></b><br>Cut ' + u.fabric.strips + ' strips @ ' + formatSize(u.accuStrip) + '&quot; x WOF for AccuQuilt.</p>' +
      '<p><b>Fabric 2:</b> Same as Fabric 1.</p>' +
      '<p><b>Rotary Cutting Tools</b><br><a href="https://shrsl.com/4mok7" target="_blank" rel="noopener noreferrer">Bloc Loc Half Rectangle Ruler</a><br><a href="https://shrsl.com/4k6t5" target="_blank" rel="noopener noreferrer">Deb Tucker Split Recs Ruler</a><br><a href="https://shrsl.com/4hz8v" target="_blank" rel="noopener noreferrer">Tri Recs Ruler</a><br><a href="https://shrsl.com/4k7h4" target="_blank" rel="noopener noreferrer">Perfect Rectangle Ruler</a></p>' +
      '<p><b>AccuQuilt Dies</b></p>' + renderDies(u.dies);
  };

  Q.flyingGeese = function (options) {
    options = options || {};
    const finishedWidth = n(options.finishedWidth, "finishedWidth");
    const finishedLength = n(options.finishedLength, "finishedLength");
    const quantity = n(options.quantity, "quantity");
    const settings = FLYING_GEESE_SIZES[String(finishedWidth)];
    if (!settings) return { type: "flyingGeese", valid: false, message: "Choose a supported Flying Geese finished size." };
    const geeseSquares = Math.ceil(quantity / 4);
    const skySquares = geeseSquares * 4;
    const skyCalc = settings[0] + 0.25;
    const geeseCalc = settings[1] + 0.25;
    const skyStrips = Math.ceil((skySquares * skyCalc) / 40);
    const geeseStrips = Math.ceil((geeseSquares * geeseCalc) / 40);
    const skyInches = Math.ceil(skyStrips * skyCalc);
    const geeseInches = Math.ceil(geeseStrips * geeseCalc);
    return {
      type: "flyingGeese", valid: true, unit: text(options.unit, ""),
      quantity: quantity, finishedWidth: finishedWidth,
      finishedLength: finishedLength, finishedLabel: settings[2],
      sky: { cutSize: settings[0], squares: skySquares, patches: quantity * 2, strips: skyStrips, inches: skyInches, yards: round2(skyInches / 36), dies: findDies(103, finishedWidth) },
      geese: { cutSize: settings[1], squares: geeseSquares, patches: quantity, strips: geeseStrips, inches: geeseInches, yards: round2(geeseInches / 36), dies: findDies(104, finishedLength) }
    };
  };

  Q.renderFlyingGeese = function (u) {
    if (!u.valid) return "<p>" + escapeHtml(u.message) + "</p>";
    return '<p class="w3-center"><b>Unit ' + escapeHtml(u.unit) + ' - Flying Geese Unit - ' + u.quantity + ' @ ' + escapeHtml(u.finishedLabel) + ' Finished</b></p>' +
      '<p class="w3-center">Watch the Flying Geese Four at a Time method.<br><a href="' + HST_VIDEO_URL + '" target="_blank" rel="noopener noreferrer"><mark>FLYING GEESE TUTORIAL</mark></a></p>' +
      '<p><b>Sky Fabric:</b> ' + u.sky.inches + ' inches or ' + u.sky.yards + ' yards.</p><ol><li>Cut ' + u.sky.strips + ' strips @ ' + formatSize(u.sky.cutSize) + '&quot; x WOF.</li><li>Sub cut ' + u.sky.squares + ' squares for FG 4 at a time.</li><li>Total Sky Patches - ' + u.sky.patches + '</li></ol>' +
      '<p><b>Geese Fabric:</b> ' + u.geese.inches + ' inches or ' + u.geese.yards + ' yards.</p><ol><li>Cut ' + u.geese.strips + ' strips @ ' + formatSize(u.geese.cutSize) + '&quot; x WOF.</li><li>Sub cut ' + u.geese.squares + ' squares for FG 4 at a time.</li><li>Total Geese Patches - ' + u.geese.patches + '</li></ol>' +
      '<p><b>AccuQuilt Dies - Sky Patches</b></p>' + renderDies(u.sky.dies) +
      '<p><b>AccuQuilt Dies - Geese Patches</b></p>' + renderDies(u.geese.dies);
  };

  Q.triangleInSquare = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const finishedSize = n(options.finishedSize, "finishedSize");
    const settings = TRIANGLE_IN_SQUARE_SIZES[String(finishedSize)];
    if (!settings) {
      return { type: "triangleInSquare", valid: false, message: "Triangle in Square finished size must be from 1 to 6 inches in half-inch increments." };
    }
    const length = settings[0];
    const mark = settings[1];
    const centerStrips = Math.ceil(quantity / settings[2]);
    const sideStrips = Math.ceil(quantity / settings[3]);
    const centerInches = Math.ceil(centerStrips * settings[4]);
    const sideInches = Math.ceil(sideStrips * settings[4]);
    return {
      type: "triangleInSquare", valid: true, quantity: quantity,
      finishedSize: finishedSize, unit: text(options.unit, ""),
      centerFabric: text(options.centerFabric, "Triangle Centers"),
      sideFabric: text(options.sideFabric, "Triangle Sides"),
      stripWidth: length, rulerMark: mark,
      centers: { strips: centerStrips, inches: centerInches, yards: round2(centerInches / 36) },
      sides: { strips: sideStrips, inches: sideInches, yards: round2(sideInches / 36) },
      dies: findDies(106, finishedSize)
    };
  };

  Q.renderTriangleInSquare = function (u) {
    if (!u.valid) return "<p>" + escapeHtml(u.message) + "</p>";
    return '<p class="w3-center"><b>Unit ' + escapeHtml(u.unit) + ' - Triangle in Square Unit - ' + u.quantity + ' @ ' + formatSize(u.finishedSize) + '&quot; Finished</b></p>' +
      '<p><b>' + escapeHtml(u.centerFabric) + '</b><br><b>Fabric:</b> ' + u.centers.inches + ' inches or ' + u.centers.yards + ' yards.</p>' +
      '<ol><li>Cut ' + u.centers.strips + ' ' + plural(u.centers.strips, "strip", "strips") + ' @ ' + formatSize(u.stripWidth) + '&quot; x WOF.</li><li>Use the Tri Tool ' + escapeHtml(u.rulerMark) + ' mark to cut ' + u.quantity + ' triangles.</li></ol>' +
      '<p><b>' + escapeHtml(u.sideFabric) + '</b><br><b>Fabric:</b> ' + u.sides.inches + ' inches or ' + u.sides.yards + ' yards.</p>' +
      '<ol><li>Fold fabric right sides together.</li><li>Cut ' + u.sides.strips + ' ' + plural(u.sides.strips, "strip", "strips") + ' @ ' + formatSize(u.stripWidth) + '&quot; x WOF.</li><li>Use the Recs Tool ' + escapeHtml(u.rulerMark) + ' mark to cut ' + u.quantity + ' left-right pairs of side triangles.</li></ol>' +
      '<p><b>Rotary Cutting Tools</b><br><a href="' + TRI_RECS_RULER_URL + '" target="_blank" rel="noopener noreferrer">EZ Quilting Tri Recs Ruler Set</a><br><a href="' + ROTARY_RULER_URL + '" target="_blank" rel="noopener noreferrer">Creative Grids Stripology Ruler</a></p>' +
      '<p><b>AccuQuilt Dies</b></p>' + renderDies(u.dies, "No dies found.");
  };

  Q.hourglass = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const finishedSize = n(options.finishedSize, "finishedSize");
    const cutSize = finishedSize + 1.25;
    const calcSize = finishedSize + 1.5;
    const numPatches = quantity * 2;
    const numSquares = Math.ceil(quantity * 2);
    const strips = Math.ceil((numSquares * calcSize) / 40);
    const inches = Math.ceil(strips * calcSize);
    return {
      type: "hourglass", quantity: quantity, finishedSize: finishedSize,
      unit: text(options.unit, ""), backgroundFabric: text(options.backgroundFabric, "Background"),
      accentFabric: text(options.accentFabric, "Accent"), cutSize: cutSize,
      numPatches: numPatches, numSquares: numSquares, strips: strips,
      inches: inches, yards: round2(inches / 36), dies: findDies(104, finishedSize)
    };
  };

  Q.renderHourglass = function (u) {
    return '<p class="w3-center"><b>Unit ' + escapeHtml(u.unit) + ' - Hourglass - ' + u.quantity + ' @ ' + formatSize(u.finishedSize) + '&quot; Finished</b></p>' +
      '<p><b>' + escapeHtml(u.backgroundFabric) + ' Fabric:</b> ' + u.inches + ' inches or ' + u.yards + ' yards.</p>' +
      '<ol><li>Cut ' + u.strips + ' ' + plural(u.strips, "strip", "strips") + ' @ ' + formatSize(u.cutSize) + '&quot; x WOF.</li><li>Sub cut ' + u.numSquares + ' squares to sew using squares, <b><i>OR</i></b></li><li>Cut each square in half twice diagonally for ' + u.numPatches + ' patches for sewing patches.</li></ol>' +
      '<p><b>' + escapeHtml(u.accentFabric) + ' Fabric:</b> Same as ' + escapeHtml(u.backgroundFabric) + ' Fabric.</p>' +
      '<p><b>Rotary Cutting Tools</b><br><a href="' + ROTARY_RULER_URL + '" target="_blank" rel="noopener noreferrer">Creative Grids Stripology Ruler</a></p>' +
      '<p><b>AccuQuilt Dies</b></p>' +
      (u.dies.length ? '<p>Click on your die below and enter ' + u.quantity + ' in Number of QST.</p>' : '') +
      renderDies(u.dies, "No dies found.");
  };

  Q.squareOnPoint = function (options) {
    options = options || {};
    const width = n(options.finishedSize, "finishedSize");
    const quantity = n(options.quantity, "quantity");
    const s = SQUARE_ON_POINT_SIZES[String(width)];
    if (!s) return { type: "squareOnPoint", valid: false, message: "Size not found." };
    const squareCalc = s[0] + 0.125;
    const squareStrips = Math.ceil((quantity * squareCalc) / 42);
    const squareInches = Math.ceil(squareStrips * squareCalc);
    const hstPatches = quantity * 4;
    const hstSquares = quantity * 2;
    const hstSize = width / 2;
    const hstCalc = s[1] + 0.125;
    const hstStrips = Math.ceil((hstSquares * hstCalc) / 42);
    const hstInches = Math.ceil(hstStrips * hstCalc);
    return {
      type: "squareOnPoint", valid: true, unit: text(options.unit, ""),
      quantity: quantity, finishedSize: width,
      hstFabric: text(options.hstFabric, "Background"),
      squareFabric: text(options.squareFabric, "Medium"),
      squareCut: s[0], hstCut: s[1], accuSize: s[2], papers: !!s[3], pattern: !!s[4],
      square: { strips: squareStrips, inches: squareInches, yards: round2(squareInches / 36), dies: s[2] ? findDies(110, s[2]) : [] },
      hst: { size: hstSize, squares: hstSquares, patches: hstPatches, strips: hstStrips, inches: hstInches, yards: round2(hstInches / 36), dies: findDies(103, hstSize) }
    };
  };

  Q.renderSquareOnPoint = function (u) {
    if (!u.valid) return "<p>" + escapeHtml(u.message) + "</p>";
    let papers = "";
    if (u.papers || u.pattern) {
      papers = '<p class="w3-center">*****</p><p><b>Paper Piecing Tools</b></p>' +
        (u.papers ? '<p><a href="https://shrsl.com/4x6x5" target="_blank" rel="noopener noreferrer">Square in a Square Foundation Papers</a></p>' : "") +
        (u.pattern ? '<p><a href="https://www.generations-quilt-patterns.com/square-in-a-square-quilt-block.html#PrintPattern" target="_blank" rel="noopener noreferrer">Printable Papers</a></p>' : "");
    }
    return '<p class="w3-center"><b>Unit ' + escapeHtml(u.unit) + ' - Square on Point Unit - ' + u.quantity + ' @ ' + formatSize(u.finishedSize) + '&quot; Finished</b></p>' +
      '<p><b>NOTE:</b> Fabric requirements are based on the Omnigrip On Point Ruler, Studio 180 Square Squared Ruler, or AccuQuilt dies.</p>' +
      '<p class="w3-center">*****</p><p><b>Square ' + escapeHtml(u.squareFabric) + ' Fabric:</b> ' + u.square.inches + ' inches or ' + u.square.yards + ' yards.</p><p><b>Rulers</b> - Follow ruler instructions and cut ' + u.quantity + ' squares.</p>' +
      '<p class="w3-center">*****</p><p><b>HST ' + escapeHtml(u.hstFabric) + ' Fabric:</b> ' + u.hst.inches + ' inches or ' + u.hst.yards + ' yards.</p><ol><li>Cut ' + u.hst.strips + ' strips @ ' + formatSize(u.hstCut) + '&quot; x WOF.</li><li>Sub cut ' + u.hst.squares + ' squares.</li><li>Cut each square diagonally for ' + u.hst.patches + ' HST patches.</li></ol>' +
      papers + '<p class="w3-center">*****</p><p><b>Rotary Cutting Tools</b></p><p><a href="https://shrsl.com/4x76u" target="_blank" rel="noopener noreferrer">Square Squared Rulers</a><br><a href="https://www.michaels.com/product/omnigrip-by-omnigrid-on-point-quilters-ruler-D501564S" target="_blank" rel="noopener noreferrer">Omnigrip On Point Ruler</a></p>' +
      '<p><b>AccuQuilt Dies - Square</b></p>' + renderDies(u.square.dies) +
      '<p><b>AccuQuilt Dies - HST</b></p>' + renderDies(u.hst.dies);
  };

  /* Add this block inside quilt-units.js before Q.calculateAndRender. */

Q.fourPatch = function (options) {
  options = options || {};

  const quantity = n(options.quantity, "quantity");
  const squareSize = n(options.squareSize, "squareSize");
  const finishedSize = n(options.finishedSize, "finishedSize");
  const numSquares = quantity * 2;
  const cutSize = squareSize + 0.5;
  const calcSize = squareSize + 1;
  const fourPatchFabric = fabric(
    numSquares,
    calcSize,
    calcSize
  );

  return {
    type: "fourPatch",
    quantity: quantity,
    squareSize: squareSize,
    finishedSize: finishedSize,
    unit: text(options.unit, ""),
    lightFabric: text(options.lightFabric, "Background"),
    darkFabric: text(options.darkFabric, "Dark"),
    numSquares: numSquares,
    cutSize: cutSize,
    fabric: fourPatchFabric,
    stripDies: findDies(123, squareSize),
    squareDies: findDies(101, squareSize)
  };
};

Q.renderFourPatch = function (u) {
  return (
    '<p class="w3-center"><b>Unit ' +
    escapeHtml(u.unit) +
    ' - Four Patch Unit - ' +
    u.quantity +
    ' @ ' +
    formatSize(u.finishedSize) +
    '&quot; Finished</b></p>' +

    '<p><b>' +
    escapeHtml(u.lightFabric) +
    ' Fabric:</b><br>' +
    u.fabric.inches +
    ' inches or ' +
    u.fabric.yards +
    ' yards.</p>' +

    '<ol><li>Cut ' +
    u.fabric.strips +
    ' ' +
    plural(u.fabric.strips, "strip", "strips") +
    ' @ ' +
    formatSize(u.cutSize) +
    '&quot; x WOF.</li>' +
    '<li>Sub cut ' +
    u.numSquares +
    ' squares.</li></ol>' +

    '<p><b>' +
    escapeHtml(u.darkFabric) +
    ' Fabric:</b> Same as ' +
    escapeHtml(u.lightFabric) +
    ' Fabric.</p>' +

    '<p>Use strip piecing to piece the Four Patch Units. ' +
    'Watch the following video tutorials:</p>' +

    '<ol>' +
    '<li><a href="https://youtu.be/0AQGe63M10U" ' +
    'target="_blank" rel="noopener noreferrer">' +
    '<mark>STRIP PIECING BASICS</mark></a></li>' +
    '<li><a href="https://youtu.be/dz6x0rliCC0" ' +
    'target="_blank" rel="noopener noreferrer">' +
    '<mark>STRIP PIECING THE FOUR PATCH</mark></a></li>' +
    '</ol>' +

    '<p><b>Rotary Cutting Tools</b><br>' +
    '<a href="' +
    ROTARY_RULER_URL +
    '" target="_blank" rel="noopener noreferrer">' +
    'Creative Grids Stripology Ruler</a></p>' +

    '<p><b>AccuQuilt Strip Cutter Dies</b></p>' +
    renderDies(
      u.stripDies,
      "No strip cutter dies found."
    ) +

    '<p><b>AccuQuilt Square Dies</b></p>' +
    renderDies(
      u.squareDies,
      "No square dies found."
    )
  );
};

Q.qstThreeFabric = function (options) {
  options = options || {};

  const quantity = n(options.quantity, "quantity");
  const numBlocks = n(options.numBlocks, "numBlocks");
  const finishedSize = n(options.finishedSize, "finishedSize");
  const cutSize = finishedSize + 1.25;
  const calcSize = finishedSize + 1.5;

  const fabric12Squares = Math.ceil(numBlocks);
  const fabric12Strips = Math.ceil((fabric12Squares * calcSize) / 40);
  const fabric12Inches = Math.ceil(fabric12Strips * calcSize);

  const fabric3Squares = Math.ceil(numBlocks * 2);
  const fabric3Strips = Math.ceil((fabric3Squares * calcSize) / 40);
  const fabric3Inches = Math.ceil(fabric3Strips * calcSize);

  return {
    type: "qstThreeFabric",
    quantity: quantity,
    numBlocks: numBlocks,
    finishedSize: finishedSize,
    unit: text(options.unit, ""),
    fabric1Name: text(options.fabric1, "Fabric 1"),
    fabric2Name: text(options.fabric2, "Fabric 2"),
    fabric3Name: text(options.fabric3, "Fabric 3"),
    cutSize: cutSize,
    fabric12: {
      squares: fabric12Squares,
      patches: numBlocks * 4,
      strips: fabric12Strips,
      inches: fabric12Inches,
      yards: round2(fabric12Inches / 36)
    },
    fabric3: {
      squares: fabric3Squares,
      patches: numBlocks * 8,
      strips: fabric3Strips,
      inches: fabric3Inches,
      yards: round2(fabric3Inches / 36)
    },
    dies: findDies(104, finishedSize)
  };
};

Q.renderQstThreeFabric = function (u) {
  return '<p class="w3-center"><b>Unit ' + escapeHtml(u.unit) +
    ' - Three-Fabric Hourglass - ' + u.quantity + ' @ ' +
    formatSize(u.finishedSize) + '&quot; Finished</b></p>' +
    '<p class="w3-center">Watch this video to learn how to piece the three-fabric hourglass unit for rotary cutting or AccuQuilt.<br>' +
    '<a href="https://youtu.be/S10CQ5gW8dU" target="_blank" rel="noopener noreferrer"><mark>QST TUTORIALS</mark></a></p>' +
    '<p><b>For Each ' + escapeHtml(u.fabric1Name) + ' and ' + escapeHtml(u.fabric2Name) + ':</b> ' +
    u.fabric12.inches + ' inches or ' + u.fabric12.yards + ' yards.</p>' +
    '<ol><li>Cut ' + u.fabric12.strips + ' ' + plural(u.fabric12.strips, "strip", "strips") +
    ' @ ' + formatSize(u.cutSize) + '&quot; x WOF.</li>' +
    '<li>Sub cut ' + u.fabric12.squares + ' ' + plural(u.fabric12.squares, "square", "squares") +
    ' to sew using squares, <b><i>OR</i></b></li>' +
    '<li>Cut each square in half twice diagonally for ' + u.fabric12.patches + ' patches.</li></ol>' +
    '<p><b>' + escapeHtml(u.fabric3Name) + ':</b> ' + u.fabric3.inches +
    ' inches or ' + u.fabric3.yards + ' yards.</p>' +
    '<ol><li>Cut ' + u.fabric3.strips + ' ' + plural(u.fabric3.strips, "strip", "strips") +
    ' @ ' + formatSize(u.cutSize) + '&quot; x WOF.</li>' +
    '<li>Sub cut ' + u.fabric3.squares + ' ' + plural(u.fabric3.squares, "square", "squares") +
    ' to sew using squares, <b><i>OR</i></b></li>' +
    '<li>Cut each square in half twice diagonally for ' + u.fabric3.patches + ' patches.</li></ol>' +
    '<p><b>Rotary Cutting Tools</b><br><a href="' + ROTARY_RULER_URL +
    '" target="_blank" rel="noopener noreferrer">Creative Grids Stripology Ruler</a></p>' +
    '<p><b>AccuQuilt Dies</b></p>' + renderDies(u.dies, "No dies found.");
};

Q.signatureUnit = function (options) {

  options =
    options || {};


  const quantity =
    n(
      options.quantity,
      "quantity"
    );


  const finishedSize =
    n(
      options.finishedSize,
      "finishedSize"
    );


  /*
   * Each Signature Unit is made from:
   *
   * 1 large square matching the
   * finished unit size.
   *
   * 2 small squares that are half
   * the finished unit size.
   */

  const smallFinishedSize =
    finishedSize / 2;


  const smallQuantity =
    quantity * 2;


  return {

    type:
      "signatureUnit",


    quantity:
      quantity,


    finishedSize:
      finishedSize,


    smallFinishedSize:
      smallFinishedSize,


    unit:
      text(
        options.unit,
        ""
      ),


    largeFabricName:
      text(
        options.largeFabric,
        "Large Square (A)"
      ),


    smallFabricName:
      text(
        options.smallFabric,
        "Small Square (B)"
      ),


    /*
     * Large base square.
     */

    largeSquare: {

      cutSize:
        finishedSize + 0.5,


      fabric:
        fabric(
          quantity,
          finishedSize + 1,
          finishedSize + 1
        ),


      dies:
        findDies(
          101,
          finishedSize
        )

    },


    /*
     * Two small corner squares
     * per Signature Unit.
     */

    smallSquare: {

      quantity:
        smallQuantity,


      cutSize:
        smallFinishedSize + 0.5,


      fabric:
        fabric(
          smallQuantity,
          smallFinishedSize + 1,
          smallFinishedSize + 1
        ),


      dies:
        findDies(
          101,
          smallFinishedSize
        )

    },


    /*
     * AccuQuilt alternatives.
     */

    signatureDies:
      findDies(
        116,
        smallFinishedSize
      ),


    hstDies:
      findDies(
        103,
        smallFinishedSize
      )

  };

};


Q.renderSignatureUnit = function (u) {

  return (

    '<p class="w3-center">' +

      '<b>' +

        'Unit ' +
        escapeHtml(
          u.unit
        ) +

        ' - Signature Unit - ' +
        u.quantity +

        ' @ ' +
        formatSize(
          u.finishedSize
        ) +
        '&quot; Finished' +

      '</b>' +

    '</p>' +


    /*
     * Large square.
     */

    '<p>' +

      '<b>' +
        escapeHtml(
          u.largeFabricName
        ) +
        ':' +
      '</b>' +

      '<br>' +

      u.largeSquare.fabric.inches +
      ' inches or ' +
      u.largeSquare.fabric.yards +
      ' yards.' +

    '</p>' +


    '<ol>' +

      '<li>' +

        'Cut ' +
        u.largeSquare.fabric.strips +
        ' ' +

        plural(
          u.largeSquare.fabric.strips,
          "strip",
          "strips"
        ) +

        ' @ ' +
        formatSize(
          u.largeSquare.cutSize
        ) +
        '&quot; x WOF.' +

      '</li>' +


      '<li>' +

        'Sub cut ' +
        u.quantity +
        ' ' +

        plural(
          u.quantity,
          "square",
          "squares"
        ) +

        '.' +

      '</li>' +

    '</ol>' +


    /*
     * Small squares.
     */

    '<p>' +

      '<b>' +
        escapeHtml(
          u.smallFabricName
        ) +
        ':' +
      '</b>' +

      '<br>' +

      u.smallSquare.fabric.inches +
      ' inches or ' +
      u.smallSquare.fabric.yards +
      ' yards.' +

    '</p>' +


    '<ol>' +

      '<li>' +

        'Cut ' +
        u.smallSquare.fabric.strips +
        ' ' +

        plural(
          u.smallSquare.fabric.strips,
          "strip",
          "strips"
        ) +

        ' @ ' +
        formatSize(
          u.smallSquare.cutSize
        ) +
        '&quot; x WOF.' +

      '</li>' +


      '<li>' +

        'Sub cut ' +
        u.smallSquare.quantity +
        ' squares.' +

      '</li>' +

    '</ol>' +


    /*
     * Cutting and piecing tools.
     */

    '<p class="w3-center">' +

      '<b>Rotary Cutting Tools</b>' +

    '</p>' +


    '<p>' +

      'Use the ' +

      '<a href="' +
        ROTARY_RULER_URL +
        '" target="_blank" ' +
        'rel="noopener noreferrer">' +

        '<mark>' +
          'Creative Grids Stripology Ruler' +
        '</mark>' +

      '</a>' +

      ' to cut strips and squares ' +
      'quickly and accurately.' +

    '</p>' +


    '<p>' +

      'Use the Stitch and Flip Method ' +
      'to piece the Signature Unit. ' +

      '<a ' +
        'href="https://youtu.be/NHHEFvtIb3I?si=5SSGSAcbAPijcxc4" ' +
        'target="_blank" ' +
        'rel="noopener noreferrer">' +

        '<mark>Click Here</mark>' +

      '</a>' +

      ' to see a tutorial on this method.' +

    '</p>' +


    /*
     * AccuQuilt Stitch-and-Flip dies.
     */

    '<p class="w3-center">' +

      '<b>' +
        'AccuQuilt Dies - Stitch and Flip' +
      '</b>' +

    '</p>' +


    '<p>' +
      '<b>Large Squares</b>' +
    '</p>' +

    renderDies(
      u.largeSquare.dies,
      "No large square dies found."
    ) +


    '<p>' +
      '<b>Small Squares</b>' +
    '</p>' +

    renderDies(
      u.smallSquare.dies,
      "No small square dies found."
    ) +


    /*
     * AccuQuilt Signature and HST dies.
     */

    '<p class="w3-center">' +

      '<b>' +
        'AccuQuilt Dies - Signature and HST' +
      '</b>' +

    '</p>' +


    '<p>' +
      '<b>Signature Patch</b>' +
    '</p>' +

    renderDies(
      u.signatureDies,
      "No signature dies found."
    ) +


    '<p>' +
      '<b>Half Square Triangles</b>' +
    '</p>' +

    renderDies(
      u.hstDies,
      "No HST dies found."
    )

  );

};
  


  /*
   * =====================================
   * CORNER POINTS UNIT
   * Converted from cornerPointsNew.php
   * =====================================
   */
  Q.cornerPoints = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const finishedSize = n(options.finishedSize, "finishedSize");
    const patchFinishedSize = finishedSize / 2;

    const squareCut = patchFinishedSize + 0.5;
    const squareCalc = patchFinishedSize + 1;
    const hstCut = patchFinishedSize + 0.875;
    const hstCalc = patchFinishedSize + 1.125;

    const numSquares = quantity;
    const numHstPatches = quantity * 2;
    const numHstSquares = quantity / 2;

    const squareFabric = fabric(
      numSquares,
      squareCalc,
      squareCalc
    );

    const hstFabric = fabric(
      numHstSquares,
      hstCalc,
      hstCalc
    );

    return {
      type: "cornerPoints",
      quantity: quantity,
      finishedSize: finishedSize,
      unit: text(options.unit, ""),
      patchFinishedSize: patchFinishedSize,
      squareCut: squareCut,
      hstCut: hstCut,
      numSquares: numSquares,
      numHstSquares: numHstSquares,
      numHstPatches: numHstPatches,
      squareFabric: squareFabric,
      hstFabric: hstFabric,
      squareDies: findDies(101, patchFinishedSize),
      stripDies: findDies(123, patchFinishedSize),
      hstDies: findDies(103, patchFinishedSize)
    };
  };

  Q.renderCornerPoints = function (u) {
    return (
      '<p class="w3-center"><b>Unit ' +
      escapeHtml(u.unit) +
      ' - Corner Points Unit - ' +
      u.quantity +
      ' @ ' +
      formatSize(u.finishedSize) +
      '&quot; Finished</b></p>' +

      '<p><b>Accent Square:</b> ' +
      u.squareFabric.inches +
      ' inches or ' +
      u.squareFabric.yards +
      ' yards.</p>' +

      '<ol><li>Cut ' +
      u.squareFabric.strips +
      ' ' +
      plural(u.squareFabric.strips, "strip", "strips") +
      ' @ ' +
      formatSize(u.squareCut) +
      '&quot; x WOF.</li>' +
      '<li>Sub cut ' +
      u.numSquares +
      ' squares.</li></ol>' +

      '<p><b>Background Square</b> - Same as Accent Square.</p>' +
      '<p class="w3-center">******</p>' +

      '<p><b>Accent HST:</b> ' +
      u.hstFabric.inches +
      ' inches or ' +
      u.hstFabric.yards +
      ' yards.</p>' +

      '<ol><li>Cut ' +
      u.hstFabric.strips +
      ' ' +
      plural(u.hstFabric.strips, "strip", "strips") +
      ' @ ' +
      formatSize(u.hstCut) +
      '&quot; x WOF.</li>' +
      '<li>Sub cut ' +
      u.quantity +
      ' squares.</li>' +
      '<li>Cut each square in half once diagonally for ' +
      u.numHstPatches +
      ' HST patches.</li></ol>' +

      '<p><b>Background HST:</b> - Same as Accent HST.</p>' +

      '<p class="w3-center"><b>AccuQuilt Dies</b></p>' +
      '<p><b>Squares</b></p>' +
      renderDies(u.squareDies, "No dies found.") +
      '<p><b>Strip Cutters For Squares</b></p>' +
      renderDies(u.stripDies, "No dies found.") +
      '<p><b>Half Square Triangles</b></p>' +
      renderDies(u.hstDies, "No dies found.")
    );
  };


  /*
   * =====================================
   * CAT'S CRADLE HST UNIT
   * Converted from catsCradleHST-New.php
   * =====================================
   */
  Q.catsCradleHST = function (options) {
    options = options || {};
    const quantity = n(options.quantity, "quantity");
    const largeFinishedSize = n(
      options.largeFinishedSize,
      "largeFinishedSize"
    );
    const smallFinishedSize = n(
      options.smallFinishedSize,
      "smallFinishedSize"
    );

    const largeCut = largeFinishedSize + 0.875;
    const largeCalc = largeFinishedSize + 1.25;
    const smallCut = smallFinishedSize + 0.875;
    const smallCalc = smallFinishedSize + 1.25;

    const numLargeSquares = Math.ceil(quantity / 2);
    const numSmallAccentSquares = Math.ceil(quantity / 2);
    const numSmallBackgroundSquares = quantity;
    const numSmallBackgroundPatches = quantity * 2;

    const largeFabric = fabric(
      numLargeSquares,
      largeCalc,
      largeCalc
    );

    const smallAccentFabric = fabric(
      numSmallAccentSquares,
      smallCalc,
      smallCalc
    );

    const smallBackgroundFabric = fabric(
      numSmallBackgroundSquares,
      smallCalc,
      smallCalc
    );

    return {
      type: "catsCradleHST",
      quantity: quantity,
      unit: text(options.unit, ""),
      largeFinishedSize: largeFinishedSize,
      smallFinishedSize: smallFinishedSize,
      largeCut: largeCut,
      smallCut: smallCut,
      numLargeSquares: numLargeSquares,
      numSmallAccentSquares: numSmallAccentSquares,
      numSmallBackgroundSquares: numSmallBackgroundSquares,
      numSmallBackgroundPatches: numSmallBackgroundPatches,
      largeFabric: largeFabric,
      smallAccentFabric: smallAccentFabric,
      smallBackgroundFabric: smallBackgroundFabric,
      largeDies: findDies(103, largeFinishedSize),
      smallDies: findDies(103, smallFinishedSize)
    };
  };

  Q.renderCatsCradleHST = function (u) {
    return (
      '<p class="w3-center"><b>Unit ' +
      escapeHtml(u.unit) +
      ' - Cat\'s Cradle Variation Unit - ' +
      u.quantity +
      ' @ ' +
      formatSize(u.largeFinishedSize) +
      '&quot; Finished</b></p>' +

      '<p><b>Large HST accent Fabric:</b> ' +
      u.largeFabric.inches +
      ' inches or ' +
      u.largeFabric.yards +
      ' yards.</p>' +
      '<ol><li>Cut ' +
      u.largeFabric.strips +
      ' ' +
      plural(u.largeFabric.strips, "strip", "strips") +
      ' @ ' +
      formatSize(u.largeCut) +
      '&quot; x WOF.</li>' +
      '<li>Sub cut ' +
      u.numLargeSquares +
      ' squares.</li>' +
      '<li>Cut each square in half once diagonally for ' +
      u.quantity +
      ' Large HST Patches.</li></ol>' +

      '<p><b>Small HST Accent Fabric:</b> ' +
      u.smallAccentFabric.inches +
      ' inches or ' +
      u.smallAccentFabric.yards +
      ' yards.</p>' +
      '<ol><li>Cut ' +
      u.smallAccentFabric.strips +
      ' ' +
      plural(u.smallAccentFabric.strips, "strip", "strips") +
      ' @ ' +
      formatSize(u.smallCut) +
      '&quot; x WOF.</li>' +
      '<li>Sub cut ' +
      u.numSmallAccentSquares +
      ' squares.</li>' +
      '<li>Cut each square in half once diagonally for ' +
      u.quantity +
      ' Small HST Accent Patches.</li></ol>' +

      '<p><b>Small HST Background Fabric:</b> ' +
      u.smallBackgroundFabric.inches +
      ' inches or ' +
      u.smallBackgroundFabric.yards +
      ' yards.</p>' +
      '<ol><li>Cut ' +
      u.smallBackgroundFabric.strips +
      ' ' +
      plural(u.smallBackgroundFabric.strips, "strip", "strips") +
      ' @ ' +
      formatSize(u.smallCut) +
      '&quot; x WOF.</li>' +
      '<li>Sub cut ' +
      u.numSmallBackgroundSquares +
      ' squares.</li>' +
      '<li>Cut each square in half once diagonally for ' +
      u.numSmallBackgroundPatches +
      ' Small HST Background Patches.</li></ol>' +

      '<p><b>Rotary Cutting Tools</b><br>' +
      '<a href="' +
      ROTARY_RULER_URL +
      '" target="_blank" rel="noopener noreferrer">' +
      'Creative Grids Stripology Ruler</a></p>' +

      '<p><b>AccuQuilt Dies</b></p>' +
      '<p><b>Large HST</b></p>' +
      renderDies(u.largeDies, "No dies found.") +
      '<p><b>Small HST</b></p>' +
      renderDies(u.smallDies, "No dies found.")
    );
  };

  Q.calculateAndRender = function (kind, options) {
    const map = {
      square: [Q.square, Q.renderSquare],
      rectangle: [Q.rectangle, Q.renderRectangle],
      halfSquareTriangle: [Q.halfSquareTriangle, Q.renderHalfSquareTriangle],
      hstPatches: [Q.hstPatches, Q.renderHstPatches],
      halfRectangleTriangle: [Q.halfRectangleTriangle, Q.renderHalfRectangleTriangle],
      flyingGeese: [Q.flyingGeese, Q.renderFlyingGeese],
      triangleInSquare: [Q.triangleInSquare, Q.renderTriangleInSquare],
      hourglass: [Q.hourglass, Q.renderHourglass],
      qstThreeFabric: [Q.qstThreeFabric, Q.renderQstThreeFabric],
      squareOnPoint: [Q.squareOnPoint, Q.renderSquareOnPoint],
      signatureUnit: [Q.signatureUnit, Q.renderSignatureUnit],
    };
    if (!map[kind]) {
    throw new Error(
      "Unknown QuiltNotes unit type: " + kind
    );
  }

  const data =
    map[kind][0](options);

  return {
    data: data,
    html: map[kind][1](data)
  };
};

  Q.helpers = {
    fabric: fabric, findDies: findDies, renderDies: renderDies,
    round2: round2, formatSize: formatSize, escapeHtml: escapeHtml
  };

  Q.squareNew = Q.square;
  Q.rectangleNew = Q.rectangle;
  Q.halfSquareTriangleNew = Q.halfSquareTriangle;
  Q.hstPatchesNew = Q.hstPatches;
  Q.halfRectangleTriangleNew = Q.halfRectangleTriangle;
  Q.flyingGeeseNew = Q.flyingGeese;
  Q.triangleInSquareNew = Q.triangleInSquare;
  Q.qstHourglassNew = Q.hourglass;
  Q.squareOnPointOmni = Q.squareOnPoint;
  Q.qstThreeFabricNew = Q.qstThreeFabric;
  Q.signatureUnitNew = Q.signatureUnit;

})(window);
