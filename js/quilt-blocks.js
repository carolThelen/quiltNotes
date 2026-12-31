/* QuiltNotes shared block lookup, form options, and display renderers v=1 */
(function (global) {
  "use strict";

  const Q = global.QuiltNotesBlocks = global.QuiltNotesBlocks || {};

  const DEFAULT_IMAGE_BASE =
    "https://cdn.jsdelivr.net/gh/CarolThelen/quiltNotes@main/images/";

  const BLOCK_SIZE_OPTIONS = {
    "2x2": [4, 5, 6, 8, 9, 10, 12, 14],
    "3x3": [3, 6, 9, 12, 15, 18],
    "4x4": [4, 6, 8, 10, 12, 14, 16],
    "5x5": [5, 10, 15, 20],
    "6x6": [6, 9, 12, 15, 18, 21, 24],
    "8x8": [8, 12, 16, 20, 24],
    "9x9": [9, 13.5, 18, 22.5],
    "12x12": [12, 18, 24]
  };

  function hasValue(value) {
    return value !== null && value !== undefined && String(value).trim() !== "" && String(value).trim().toLowerCase() !== "null";
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttribute(value) {
    return escapeHtml(value);
  }

  function formatSize(value) {
    const number = Number(value);
    return Number.isFinite(number)
      ? parseFloat(number.toFixed(3)).toString()
      : String(value);
  }

 function buildImageUrl(value, imageBase) {
  if (!hasValue(value)) return "";

  const image = String(value).trim();

  // Already a complete URL
  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  // Images with an explicit directory
  if (/^images\d*\//i.test(image)) {
    return "https://cdn.jsdelivr.net/gh/CarolThelen/quiltNotes@main/" + image;
  }

  // Older lookup files containing filenames only
  return (imageBase || DEFAULT_IMAGE_BASE) + image.replace(/^\/+/, "");
}

  function getBlockName(block, fallback) {
    if (!block) return fallback || "Quilt Block";
    return block.blkName || block.galleryName || block.name || fallback || "Quilt Block";
  }

  function getLookup(lookupName) {
    if (!global.BLOCKS || !global.BLOCKS[lookupName]) return null;
    return global.BLOCKS[lookupName];
  }

  Q.find = function (lookupName, blockNumber) {
    const lookup = getLookup(lookupName);

    if (!lookup) {
      console.error('BLOCKS["' + lookupName + '"] is not loaded.');
      return null;
    }

    if (Array.isArray(lookup)) {
      const match = lookup.find(function (item) {
        return item && Number(item.number) === Number(blockNumber);
      });
      if (match) return match;
    }

    if (lookup[blockNumber]) return lookup[blockNumber];
    if (lookup[String(blockNumber)]) return lookup[String(blockNumber)];

    console.error(
      "Block " + blockNumber + ' was not found in BLOCKS["' + lookupName + '"].'
    );
    return null;
  };

  Q.findAny = function (blockNumber) {
    if (!global.BLOCKS) return null;
    const lookupNames = Object.keys(global.BLOCKS);

    for (let index = 0; index < lookupNames.length; index += 1) {
      const match = Q.find(lookupNames[index], blockNumber);
      if (match) return match;
    }

    return null;
  };

  Q.getBlockSizes = function (lookupName, options) {
    options = options || {};
    const mode = options.mode || "grid";

    if (mode === "fixed") {
      const fixedSize = Number(options.fixedSize);
      return Number.isFinite(fixedSize) && fixedSize > 0 ? [fixedSize] : [];
    }

    if (mode === "custom") {
      return Array.isArray(options.sizes)
        ? options.sizes.map(Number).filter(function (size) {
            return Number.isFinite(size) && size > 0;
          })
        : [];
    }

    return Array.isArray(BLOCK_SIZE_OPTIONS[lookupName])
      ? BLOCK_SIZE_OPTIONS[lookupName].slice()
      : [];
  };

  Q.populateBlockSizes = function (selectOrId, lookupName, options) {
    options = options || {};

    const select = typeof selectOrId === "string"
      ? document.getElementById(selectOrId)
      : selectOrId;

    if (!select) {
      console.error("Block size select could not be found.");
      return [];
    }

    const sizes = Q.getBlockSizes(lookupName, options);
    select.innerHTML = "";

    if (!sizes.length) {
      const unavailable = document.createElement("option");
      unavailable.value = "";
      unavailable.textContent = "No block sizes available";
      unavailable.disabled = true;
      unavailable.selected = true;
      select.appendChild(unavailable);
      return [];
    }

    if ((options.mode || "grid") !== "fixed") {
      const prompt = document.createElement("option");
      prompt.value = "";
      prompt.textContent = options.prompt || "Select Finished Block Size";
      prompt.disabled = true;
      prompt.selected = !hasValue(options.selectedSize);
      select.appendChild(prompt);
    }

    sizes.forEach(function (size) {
      const option = document.createElement("option");
      option.value = String(size);
      option.textContent = formatSize(size) + '"';
      if (Number(options.selectedSize) === Number(size)) option.selected = true;
      select.appendChild(option);
    });

    if ((options.mode || "grid") === "fixed") {
      select.value = String(sizes[0]);
      if (options.hideFixed !== false) select.style.display = "none";
    }

    return sizes;
  };

  function renderImage(value, alt, options) {
    options = options || {};
    if (!hasValue(value)) return "";

    return (
      '<p class="w3-center">' +
        '<img src="' + escapeAttribute(buildImageUrl(value, options.imageBase)) + '"' +
        ' style="width:' + escapeAttribute(options.width || "40%") + ';max-width:100%;height:auto;"' +
        ' alt="' + escapeAttribute(alt || "Quilt block image") + '">' +
      "</p>"
    );
  }

  function renderResourceLink(url, label, title) {
    if (!hasValue(url)) return "";
    return (
      '<p class="w3-center">' +
        '<a class="w3-button w3-blue-gray w3-margin-small"' +
        ' href="' + escapeAttribute(url) + '"' +
        ' target="_blank" rel="noopener noreferrer"' +
        ' title="' + escapeAttribute(title || label) + '">' +
        escapeHtml(label) +
        "</a>" +
      "</p>"
    );
  }

Q.renderBlockResources = function (
  block,
  options
) {
  options = options || {};

  if (!block) {
    return "";
  }

  const links = [];

  if (
    hasValue(
      block.instructions
    )
  ) {
    links.push(
      renderResourceLink(
        block.instructions,
        options.instructionsLabel ||
          "Download Instructions",
        "Open instructions for " +
          getBlockName(
            block
          )
      )
    );
  }

  /*
   * =====================================
   * EQ8 DOWNLOAD
   * =====================================
   *
   * Support the standard eq8 field plus
   * several earlier field-name variations.
   */
  const eq8Url =
    block.eq8 ||
    block.EQ8 ||
    block.eq8File ||
    block.eq8Url ||
    "";

  if (
    hasValue(
      eq8Url
    )
  ) {
    links.push(
      renderResourceLink(
        eq8Url,
        options.eq8Label ||
          "Download EQ8 File",
        "Open EQ8 file for " +
          getBlockName(
            block
          )
      )
    );
  }

  if (
    hasValue(
      block.video
    )
  ) {
    links.push(
      renderResourceLink(
        block.video,
        options.videoLabel ||
          "Watch Video Tutorial",
        block.videoAlt ||
          (
            "Watch video tutorial for " +
            getBlockName(
              block
            )
          )
      )
    );
  }

  return links.length
    ? (
        '<div class="w3-container block-resources">' +
        links.join(
          ""
        ) +
        "</div>"
      )
    : "";
};


  Q.renderBlockInformationHtml = function (block, blockNumber, options) {
    options = options || {};

    if (!block) {
      return (
        '<p class="w3-center">Block ' + escapeHtml(blockNumber) +
        " could not be loaded from the block lookup file.</p>" +
        '<p class="w3-center"><b>*** Always Cut and Piece A Test Block ***</b></p>'
      );
    }

    const blockName = getBlockName(block, "Block " + blockNumber);
    let html = "";

    if (options.showTitle !== false) {
      html += '<h2 class="w3-center">' + escapeHtml(blockName) + "</h2>";
    }

    html += renderImage(
      block.image,
      block.imageAlt || block.image_alt || blockName,
      { imageBase: options.imageBase, width: options.imageWidth || "40%" }
    );

/*
 * =====================================
 * SAMPLE QUILT IMAGES
 * =====================================
 *
 * qImage is displayed when available.
 *
 * qImage2 is also displayed when
 * available.
 */

html += Q.renderQuiltImages(
  block,
  {
    imageBase:
      options.imageBase,

    imageWidth:
      options.quiltImageWidth ||
      "60%",

    showHeading:
      false
  }
);


    if (hasValue(block.description)) {
      html += '<div class="w3-container block-description">' + block.description + "</div>";
    }

    html += Q.renderBlockResources(block, options);

    if (options.showTestBlockWarning !== false) {
      html += '<p class="w3-center"><b>*** Always Cut and Piece A Test Block ***</b></p>';
    }

    return html;
  };

  Q.renderBlockInformation = function (block, targetOrId, blockNumber, options) {
    const target = typeof targetOrId === "string"
      ? document.getElementById(targetOrId)
      : targetOrId;

    if (!target) {
      console.error("Block information target could not be found.");
      return "";
    }

    const html = Q.renderBlockInformationHtml(block, blockNumber, options);
    target.innerHTML = html;
    return html;
  };

  Q.renderResultsHeader = function (block, options) {
    options = options || {};
    if (!block) return "";

    let html = "";

    if (options.showTitle === true) {
      html += '<h2 class="w3-center">' + escapeHtml(getBlockName(block)) + "</h2>";
    }

    html += renderImage(
      block.diagram,
      block.diagramAlt || block.diagram_alt || (getBlockName(block) + " cutting and piecing diagram"),
      { imageBase: options.imageBase, width: options.diagramWidth || "40%" }
    );

    return html;
  };

  Q.renderPiecing = function (block, options) {
    options = options || {};
    if (!block || !hasValue(block.piecing)) return "";

    return (
      '<div class="w3-container block-piecing">' +
        (options.showHeading === false
          ? ""
          : '<p class="w3-center"><b>' + escapeHtml(options.heading || "Piecing") + "</b></p>") +
        block.piecing +
      "</div>"
    );
  };

  Q.renderQuiltImages = function (block, options) {
    options = options || {};
    if (!block) return "";

    const images = [];

    if (hasValue(block.qImage)) {
      images.push(renderImage(
        block.qImage,
        block.qImageAlt || (getBlockName(block) + " quilt layout"),
        { imageBase: options.imageBase, width: options.imageWidth || "60%" }
      ));
    }

    if (hasValue(block.qImage2)) {
      images.push(renderImage(
        block.qImage2,
        block.qImage2Alt || (getBlockName(block) + " alternate quilt layout"),
        { imageBase: options.imageBase, width: options.imageWidth || "60%" }
      ));
    }

    if (!images.length) return "";

    return (
      '<div class="w3-container block-quilt-images">' +
        (options.showHeading === false
          ? ""
          : '<p class="w3-center"><b>' + escapeHtml(options.heading || "Sample Quilt Layout") + "</b></p>") +
        images.join("") +
      "</div>"
    );
  };

 Q.renderAllResultsExtras =
  function (
    block,
    options
  ) {

    options =
      options || {};


    return Q.renderPiecing(
      block,
      options.piecing || {}
    );

  };

  Q.getSizeOptions = function () {
    const copy = {};
    Object.keys(BLOCK_SIZE_OPTIONS).forEach(function (key) {
      copy[key] = BLOCK_SIZE_OPTIONS[key].slice();
    });
    return copy;
  };

  Q.helpers = Q.helpers || {};
  Q.helpers.hasValue = hasValue;
  Q.helpers.escapeHtml = escapeHtml;
  Q.helpers.escapeAttribute = escapeAttribute;
  Q.helpers.formatSize = formatSize;
  Q.helpers.buildImageUrl = buildImageUrl;
  Q.helpers.getBlockName = getBlockName;

})(window);
