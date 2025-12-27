/**
 * @typedef {object} Point
 * @property {number} x
 * @property {number} y
 */
const π = Math.PI;
const tools = {
  /** Constant for circle bezier curve control point calculation */
  CIRCLE: (4 * (Math.SQRT2 - 1)) / 3,
  /** Constant for square root of 3 */
  SQRT3: 1.7320508075688772,
  /**
   * Calculates the mean (average) of an array of numbers
   * @param {number[]} nums - Array of numbers to calculate mean from
   * @returns {number} The mean value
   */
  mean: (nums) => nums.reduce((a, b) => a + b) / nums.length,
  /**
   * Linear interpolation between two numbers
   * @param {number} a - Start value
   * @param {number} b - End value
   * @param {number} t - Interpolation factor (0-1)
   * @returns {number} Interpolated value
   */
  lerp: (a, b, t) => a + (b - a) * t,
  /**
   * Rounds a number to specified decimal places
   * @param {number} num - Number to round
   * @param {number} [digits=2] - Number of decimal places
   * @returns {number} Rounded number
   */
  round: (num, digits = 2) => {
    const ten = 10 ** Math.round(digits);
    return Math.round(num * ten) / ten;
  },
  /**
   * Applies Gaussian smoothing to a set of points
   * @param {Point[]} [points=[]] - Array of points to smooth
   * @param {number} [strength=2] - Smoothing strength
   * @returns {Point[]} Smoothed points
   */
  gauss: (points = [], strength = 2) => {
    // https://support.ptc.com/help/mathcad/r9.0/en/index.html#page/PTC_Mathcad_Help/gaussian_kernel_smoothing.html
    // K(t)=\frac{e^{\left(-\frac{t^{2}}{2\cdot0.37^{2}}\right)}}{0.37\sqrt{2\pi}}
    const K = (t) => 1.078 * Math.exp(-(t * t) / 0.2738);
    return points.map((point) => {
      const x = point.x;
      let Σn = 0;
      let Σd = 0;
      for (const p of points) {
        const k = K((x - p.x) / strength);
        Σd += k;
        Σn += k * p.y;
      }
      return {
        x,
        y: Σn / Σd,
      };
    });
  },
  /**
   * Creates a smooth path from a set of points using cubic bezier curves
   * @param {Point[]} [points=[]] - Array of points to create path from
   * @param {boolean} [close=false] - Whether to close the path
   * @param {number} [strength=1] - Smoothing strength
   * @returns {object} Object containing path data and segments
   */
  smooth: (points = [], close = false, strength = 1) => {
    const data = {
      segments: [],
    };
    if (close) {
      const last1 = points[points.length - 1];
      const last2 = points[points.length - 2];
      points.push(points[0]);
      points.push(points[1]);
      points.push(points[2]);
      points.push(points[3]);
      points.unshift(last1);
      points.unshift(last2);
    }

    const size = points.length;
    const last = size - 4;
    const start = close * 2;
    const startX = points[start];
    const startY = points[start + 1];
    data.start = [startX, startY];
    let path = `M${data.start}`;
    const max = size - 2 - start;

    for (let i = start; i < max; i += 2) {
      const x0 = i ? points[i - 2] : points[0];
      const y0 = i ? points[i - 1] : points[1];

      const x1 = points[i];
      const y1 = points[i + 1];

      const x2 = points[i + 2];
      const y2 = points[i + 3];

      const x3 = i != last ? points[i + 4] : x2;
      const y3 = i != last ? points[i + 5] : y2;

      const cp1x = x1 + ((x2 - x0) / 6) * strength;
      const cp1y = y1 + ((y2 - y0) / 6) * strength;

      const cp2x = x2 - ((x3 - x1) / 6) * strength;
      const cp2y = y2 - ((y3 - y1) / 6) * strength;

      const segment = [cp1x, cp1y, cp2x, cp2y, x2, y2];
      data.segments.push(segment);
      path += `C${segment}`;
    }

    data.path = path;
    return data;
  },
  /**
   * Converts degrees to radians
   * @param {number} α - Angle in degrees
   * @returns {number} Angle in radians
   */
  rad: (α) => (α / 180) * π,
  /**
   * Converts radians to degrees
   * @param {number} α - Angle in radians
   * @returns {number} Angle in degrees
   */
  deg: (α) => (α / π) * 180,
  /**
   * Creates a pseudo-random number generator with a seed
   * @param {number} [seed=42] - Seed value for random number generation
   * @returns {Function} Function that returns random numbers between 0 and 1
   */
  almostRandom:
    (seed = 42) =>
    () =>
      ((seed * 9301 + 49297) % 233280) / 233280,
  /**
   * Converts quadratic bezier curve to cubic bezier curve control points
   * @param {number} x1 - Start point x
   * @param {number} y1 - Start point y
   * @param {number} ax - Control point x
   * @param {number} ay - Control point y
   * @param {number} x2 - End point x
   * @param {number} y2 - End point y
   * @returns {number[]} Array of cubic bezier control points
   */
  q2c: (x1, y1, ax, ay, x2, y2) => {
    const _13 = 1 / 3;
    const _23 = 2 / 3;
    return [
      _13 * x1 + _23 * ax,
      _13 * y1 + _23 * ay,
      _13 * x2 + _23 * ax,
      _13 * y2 + _23 * ay,
      x2,
      y2,
    ];
  },
  /**
   * Determines which side of a line a point lies on
   * @param {Point} s - Start point of line
   * @param {Point} e - End point of line
   * @param {Point} p - Point to check
   * @returns {number} -1 for left side, 1 for right side, 0 for on line
   */
  side: (s, e, p) => Math.sign((s.x - e.x) * (p.y - s.y) - (s.y - e.y) * (p.x - s.x)),
  /**
   * Calculates perpendicular distance from a point to a line
   * @param {Point} s - Start point of line
   * @param {Point} e - End point of line
   * @param {Point} p - Point to calculate distance from
   * @returns {number} Perpendicular distance
   */
  perpendicularDistance: (s, e, p) => {
    const x1 = e.x - s.x;
    const y1 = e.y - s.y;
    const x2 = p.x - s.x;
    const y2 = p.y - s.y;
    const k = (x1 * x2 + y1 * y2) / (x1 * x1 + y1 * y1);
    return Math.hypot(x2 - k * x1, y2 - k * y1);
  },
  /**
   * Finds the closest point on a line segment to a given point
   * @param {Point} s - Start point of line segment
   * @param {Point} e - End point of line segment
   * @param {Point} p - Point to find closest point to
   * @returns {Array} Array containing [distance, x, y] of closest point
   */
  closestPoint: (s, e, p) => {
    const x1 = e.x - s.x;
    const y1 = e.y - s.y;
    const x2 = p.x - s.x;
    const y2 = p.y - s.y;
    const k = (x1 * x2 + y1 * y2) / (x1 * x1 + y1 * y1);
    const gx = s.x + k * x1;
    const gy = s.y + k * y1;
    if (
      Math.sign(s.x - gx) + Math.sign(e.x - gx) == 0 &&
      Math.sign(s.y - gy) + Math.sign(e.y - gy) == 0
    ) {
      return [Math.hypot(gx, gy), gx, gy];
    }
    const d1 = Math.hypot(s.x - p.x, s.y - p.y);
    const d2 = Math.hypot(e.x - p.x, e.y - p.y);
    return d1 < d2 ? [d1, s.x, s.y] : [d2, e.x, e.y];
  },
  /**
   * Calculates angle between two vectors
   * @param {Point} a - Start point of first vector
   * @param {Point} b - End point of first vector
   * @param {Point} c - Start point of second vector
   * @param {Point} d - End point of second vector
   * @returns {number} Angle in degrees
   */
  angleBetweenVectors: (a, b, c, d) => (tools.angleBetweenVectorsπ(a, b, c, d) * 180) / π,
  /**
   * Calculates angle between two vectors (radians version)
   * @param {Point} a - Start point of first vector
   * @param {Point} b - End point of first vector
   * @param {Point} c - Start point of second vector
   * @param {Point} d - End point of second vector
   * @returns {number} Angle in radians
   */
  angleBetweenVectorsπ: (a, b, c, d) =>
    Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          ((b.x - a.x) * (d.x - c.x) + (b.y - a.y) * (d.y - c.y)) /
            (Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(d.x - c.x, d.y - c.y)),
        ),
      ),
    ),
  /**
   * Calculates the angle between two vectors formed by three points
   * @param {Point} a - Common vertex point
   * @param {Point} b - End point of first vector
   * @param {Point} c - End point of second vector
   * @returns {number} Angle in radians between vectors ab and ac
   */
  angleFrom3Points: (a, b, c) =>
    Math.acos(
      ((b.x - a.x) * (c.x - a.x) + (b.y - a.y) * (c.y - a.y)) /
        (Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(c.x - a.x, c.y - a.y)),
    ),
  /**
   * Calculates area of a polygon using the shoelace formula
   * @param {Point[]} points - Array of points forming the polygon
   * @returns {number} Area of the polygon
   */
  rectArea: (points) => {
    let area = 0;

    for (let i = 0, j = points.length - 1; i < points.length; j = i, i++) {
      const point1 = points[i];
      const point2 = points[j];
      area += point1.x * point2.y;
      area -= point1.y * point2.x;
    }

    return area / 2;
  },
  /**
   * Calculates the centroid (geometric center) of a polygon
   * @param {Point[]} points - Array of points forming the polygon
   * @returns {Point} Centroid coordinates
   */
  centroid: (points) => {
    let x = 0;
    let y = 0;

    for (let i = 0, j = points.length - 1; i < points.length; j = i, i++) {
      const point1 = points[i];
      const point2 = points[j];
      const f = point1.x * point2.y - point2.x * point1.y;
      x += (point1.x + point2.x) * f;
      y += (point1.y + point2.y) * f;
    }

    const f = tools.rectArea(points) * 6;

    return { x: x / f, y: y / f };
  },
  /**
   * Simplifies a polygon using the Ramer-Douglas-Peucker algorithm
   * @param {Point[]} points - Array of points to simplify
   * @param {number} [ε=1] - Tolerance for simplification
   * @returns {Point[]} Simplified points
   */
  simplify: (points, ε = 1) => {
    if (!points.length) {
      return points;
    }
    let dmax = 0;
    let index = 0;
    let end = points.length - 1;
    if (end && points[0].x == points[end].x && points[0].y == points[end].y) {
      end--;
    }
    for (let i = 1; i < end; i++) {
      const d = tools.perpendicularDistance(points[0], points[end], points[i]);
      if (d > dmax) {
        index = i;
        dmax = d;
      }
    }
    let res = [];
    if (dmax > ε) {
      const res1 = tools.simplify(points.slice(0, index), ε);
      const res2 = tools.simplify(points.slice(index), ε);
      res = [...res1.slice(0, res1.length - 1), ...res2];
    } else {
      res = [points[0], points[end]];
    }
    return res;
  },
  /**
   * Rotates a point around a center point
   * @param {Point} cxy - Center point to rotate around
   * @param {Point} xy - Point to rotate
   * @param {number} angle - Rotation angle in radians
   * @returns {Point} Rotated point coordinates
   */
  rotate: (cxy, xy, angle) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = cos * (xy.x - cxy.x) + sin * (xy.y - cxy.y) + cxy.x;
    const y = cos * (xy.y - cxy.y) - sin * (xy.x - cxy.x) + cxy.y;
    return { x, y };
  },
  /**
   * Calculates intersection point of two lines
   * @param {Point} p0 - Start point of first line
   * @param {Point} p1 - End point of first line
   * @param {Point} p2 - Start point of second line
   * @param {Point} p3 - End point of second line
   * @returns {Point} Intersection point coordinates
   */
  intersection: (p0, p1, p2, p3) => {
    const m1 = (p0.y - p1.y) / (p0.x - p1.x || 10e-4);
    const m2 = (p2.y - p3.y) / (p2.x - p3.x || 10e-4);
    const x = (m1 * p0.x - p0.y - m2 * p3.x + p3.y) / (m1 - m2);
    const y = m1 * (x - p0.x) + p0.y;
    return { x, y };
  },
  /**
   * Creates SVG path commands for an X mark
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} [sz=5] - Size of the mark
   * @returns {Array} Array of SVG path commands
   */
  mark: (x, y, sz = 5) => [
    ["M", x - sz, y - sz],
    ["l", sz * 2, sz * 2],
    ["m", 0, -sz * 2],
    ["l", -sz * 2, sz * 2],
  ],
  /**
   * Creates SVG path commands for a plus mark
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} [sz=5] - Size of the mark
   * @returns {Array} Array of SVG path commands
   */
  mark2: (x, y, sz = 5) => [
    ["M", x - sz, y],
    ["h", sz * 2],
    ["m", -sz, -sz],
    ["v", sz * 2],
  ],
  /**
   * Creates SVG path commands for a filled circle
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} [r=2.5] - Radius
   * @returns {Array} Array of SVG path commands
   */
  disc: (x, y, r = 2.5) => [
    ["M", x, y - r],
    ["a", r, r, 0, 0, 0, 0, 2 * r],
    ["a", r, r, 0, 0, 0, 0, 2 * -r],
    ["z"],
  ],
  /**
   * Creates SVG path commands for a square
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} [r=2.5] - Radius
   * @param {number} [φ=0] - Angle of rotation
   * @returns {Array} Array of SVG path commands
   */
  square: (x, y, r = 2.5, φ = 0) => {
    const d = r * Math.SQRT2;
    const { sin, cos } = Math;
    const α = φ + π / 4;
    const s = d * sin(α);
    const c = d * cos(α);
    return [
      ["M", x + c, y + s],
      ["L", x - s, y + c],
      ["L", x - c, y - s],
      ["L", x + s, y - c],
      ["z"],
    ];
  },
  /**
   * Creates SVG path commands for a square
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} [r=2.5] - Radius #1
   * @param {number} [r2=1.5] - Radius #2
   * @param {number} [φ=0] - Angle of rotation
   * @returns {Array} Array of SVG path commands
   */
  square2: (x, y, r = 2.5, r2 = 1.5, φ = 0) => {
    const d = r * Math.SQRT2;
    const d2 = r2 * Math.SQRT2;
    const { sin, cos } = Math;
    const α = φ + π / 4;
    const s = d * sin(α);
    const c = d * cos(α);
    const s2 = d2 * sin(α);
    const c2 = d2 * cos(α);
    return [
      ["M", x + c, y + s],
      ["L", x - s, y + c],
      ["L", x - c, y - s],
      ["L", x + s, y - c],
      ["z"],
      ["M", x + c2, y + s2],
      ["L", x + s2, y - c2],
      ["L", x - c2, y - s2],
      ["L", x - s2, y + c2],
      ["z"],
    ];
  },
  /**
   * Creates SVG path commands for a torus (ring)
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} [r1=2.5] - Outer radius
   * @param {number} [r2=1.5] - Inner radius
   * @returns {Array} Array of SVG path commands
   */
  tor: (x, y, r1 = 2.5, r2 = 1.5) => [
    ["M", x, y - r1],
    ["a", r1, r1, 0, 0, 0, 0, 2 * r1],
    ["a", r1, r1, 0, 0, 0, 0, 2 * -r1],
    ["z"],
    ["M", x, y - r2],
    ["a", r2, r2, 0, 0, 1, 0, 2 * r2],
    ["a", r2, r2, 0, 0, 1, 0, 2 * -r2],
    ["z"],
  ],
  /**
   * Creates SVG path commands for an arrow
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} α - Angle in radians
   * @returns {Array} Array of SVG path commands
   */
  arrow: (x, y, α, size = 5) => {
    const xy1 = tools.rotateπ({ x, y }, { x: x - size, y: y - size / 2 }, α);
    const xy2 = tools.rotateπ({ x, y }, { x: x - size, y: y + size / 2 }, α);
    return [
      ["M", x, y],
      ["L", xy1.x, xy1.y],
      ["M", x, y],
      ["L", xy2.x, xy2.y],
    ];
  },
  doubleArrow: (s, e, size = 5) => {
    const α = Math.atan2(s.y - e.y, s.x - e.x);
    return [
      ["M", s.x, s.y],
      ["L", e.x, e.y],
      ...tools.arrow(e.x, e.y, -α + π, size),
      ...tools.arrow(s.x, s.y, -α, size),
    ];
  },
  bigline: (s, e) => {
    const max = 5e3;
    if (s.x == e.x) {
      return [
        ["M", s.x, 0],
        ["L", s.x, max],
      ];
    }
    if (s.y == e.y) {
      return [
        ["M", 0, s.y],
        ["L", max, s.y],
      ];
    }
    const points = [
      tools.intersection({ x: 0, y: 0 }, { x: 10, y: 0 }, s, e),
      tools.intersection({ x: 0, y: max }, { x: 10, y: max }, s, e),
      tools.intersection({ x: 0, y: 0 }, { x: 0, y: 10 }, s, e),
      tools.intersection({ x: max, y: 0 }, { x: max, y: 10 }, s, e),
    ].filter((p) => p.x >= -1 && p.x <= max + 1 && p.y >= -1 && p.y <= max + 1);
    return [
      ["M", points[0].x, points[0].y],
      ["L", points[1].x, points[1].y],
    ];
  },
  /**
   * Triggers download of a file
   * @param {string} url - URL or data URL to download
   * @param {string} [name="download.txt"] - Name of the downloaded file
   */
  download: (url, name = "download.txt") => {
    const element = document.createElement("a");
    element.setAttribute("href", url);
    element.setAttribute("download", name);
    element.style.display = "none";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  },
  /**
   * Sets up file drop handling for the document
   * @param {object} [desc={}] - Configuration object for file handling
   * @param {Function} [desc.image] - Callback for image files
   * @param {Function} [desc.text] - Callback for text files
   * @param {Function} [desc.json] - Callback for JSON files
   */
  setupFileDrop: (desc = {}) => {
    document.body.ondragenter = (e) => {
      e.stopPropagation();
      e.preventDefault();
    };
    document.body.ondragover = (e) => {
      e.stopPropagation();
      e.preventDefault();
    };
    document.body.ondrop = (e) => {
      e.stopPropagation();
      e.preventDefault();
      const dt = e.dataTransfer;
      const files = dt.files;
      const file = files[0];
      const reader = new FileReader();
      if (file.type.startsWith("image/") && desc.image) {
        reader.onload = (e) => loadImg(e.target.result, file.type);
        reader.readAsDataURL(file);
      }
      if (file.type.startsWith("text/") && desc.text) {
        reader.onload = (e) => desc.text(e.target.result, file.type);
        reader.readAsText(file);
      }
      if (file.type == "application/json" && desc.json) {
        reader.onload = (e) => {
          let res;
          try {
            res = JSON.parse(e.target.result);
          } catch (e) {
            res = { error: e.message };
          }
          desc.json(res);
        };
        reader.readAsText(file);
      }
    };
    const loadImg = (url) => {
      const img = new Image();
      const src = url;
      img.onload = (e) => desc.image(e.target);
      img.onerror = (e) => {
        e.preventDefault();
        e.stopPropagation();
        desc.image();
      };
      img.src = src;
    };
  },
  /**
   * Converts array of points to SVG path commands
   * @param {Point[]} points - Array of points to convert
   * @returns {Array} Array of SVG path commands
   */
  points2path: (points) => {
    const pathdesc = [];
    for (const point of points) {
      pathdesc.push([pathdesc.length ? "L" : "M", point.x, point.y]);
    }
    return pathdesc;
  },
  /**
   * Converts a line to cubic bezier curve control points
   * @param {number} x1 - Start point x
   * @param {number} y1 - Start point y
   * @param {number} x2 - End point x
   * @param {number} y2 - End point y
   * @returns {Array} Array of cubic bezier control points
   */
  line2cubic: (x1, y1, x2, y2) => [
    "C",
    (2 * x1 + x2) / 3,
    (2 * y1 + y2) / 3,
    (2 * x2 + x1) / 3,
    (2 * y2 + y1) / 3,
    x2,
    y2,
  ],
  /**
   * Projects a point onto a line segment
   * @param {Point} s - Start point of line segment
   * @param {Point} e - End point of line segment
   * @param {Point} p - Point to project
   * @returns {Point} Projected point coordinates
   */
  proj: (s, e, p) => {
    const x1 = e.x - s.x;
    const y1 = e.y - s.y;
    const x2 = p.x - s.x;
    const y2 = p.y - s.y;
    const k = (x1 * x2 + y1 * y2) / (x1 * x1 + y1 * y1);
    return { x: s.x + k * x1, y: s.y + k * y1 };
  },
  /**
   * Finds a distance from the point to a given point
   * @param {Point} s - Target point
   * @param {Point} p - Point to find closest point to
   * @returns {object} Object containing closest point coordinates and distance
   */
  dist2point(s, p) {
    return { ...s, d: Math.hypot(p.x - s.x, p.y - s.y) };
  },
  /**
   * Finds the closest point on a line to a given point
   * @param {Point} s - Starting point of the line
   * @param {Point} e - End point of the line
   * @param {Point} p - Point to find closest point to
   * @returns {object} Object containing closest point coordinates and distance
   */
  dist2line(s, e, p) {
    const μ = tools.proj(s, e, p);
    return { ...μ, d: Math.hypot(p.x - μ.x, p.y - μ.y) };
  },
  /**
   * Finds the closest point on a line segment to a given point
   * @param {Point} s - Starting point of the line segment
   * @param {Point} e - End point of the line segment
   * @param {Point} p - Point to find closest point to
   * @returns {object} Object containing closest point coordinates and distance
   */
  dist2ray(s, e, p) {
    const μ = tools.proj(s, e, p);
    if (
      (e.x >= s.x ? μ.x >= s.x : μ.x <= s.x) &&
      (e.y >= s.y ? μ.y >= s.y : μ.y <= s.y)
    ) {
      return { ...μ, d: Math.hypot(p.x - μ.x, p.y - μ.y) };
    }
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    return { ...s, d };
  },
  /**
   * Finds the closest point on a line segment to a given point
   * @param {Point} s - Starting point of the line segment
   * @param {Point} e - End point of the line segment
   * @param {Point} p - Point to find closest point to
   * @returns {object} Object containing closest point coordinates and distance
   */
  dist2segment(s, e, p) {
    const μ = tools.proj(s, e, p);
    const sort = (a, b) => a - b;
    const [sx, bx] = [s.x, e.x].sort(sort);
    const [sy, by] = [s.y, e.y].sort(sort);
    if (μ.x >= sx && μ.x <= bx && μ.y >= sy && μ.y <= by) {
      return { ...μ, d: Math.hypot(p.x - μ.x, p.y - μ.y) };
    }
    const sd = Math.hypot(p.x - s.x, p.y - s.y);
    const ed = Math.hypot(p.x - e.x, p.y - e.y);
    if (sd < ed) {
      return { ...s, d: sd };
    } else {
      return { ...e, d: ed };
    }
  },
  /**
   * Finds the closest point on a circle to a given point
   * @param {Point} c - Center of the circle
   * @param {number} r - Radius of the circle
   * @param {Point} p - Point to find closest point to
   * @returns {object} Object containing closest point coordinates and distance
   */
  dist2circle(c, r, p) {
    const α = Math.atan2(p.y - c.y, p.x - c.x);
    return {
      d: Math.abs(Math.hypot(c.x - p.x, c.y - p.y) - r),
      x: c.x + r * Math.cos(α),
      y: c.y + r * Math.sin(α),
    };
  },
  dist2V(x, p) {
    return {
      x,
      y: p.y,
      d: Math.abs(p.x - x),
    };
  },
  dist2H(y, p) {
    return {
      x: p.x,
      y,
      d: Math.abs(p.y - y),
    };
  },
  /**
   * Finds the closest point on a polyline to a given point
   * @param {Point[]} dots - Array of points forming the polyline
   * @param {Point} p - Point to find closest point to
   * @returns {object} Object containing closest point coordinates and distance
   */
  dist2polyline: (dots, p) => {
    if (!dots.length) {
      return { x: Number.NaN, y: Number.NaN, d: Number.NaN };
    }
    if (dots.length == 1) {
      const dot = dots[0];
      return { x: dot.x, y: dot.y, d: Math.hypot(p.x - dot.x, p.y - dot.y) };
    }
    let small = Number.POSITIVE_INFINITY;
    let point;
    for (let i = 1; i < dots.length; i++) {
      const dot1 = dots[i - 1];
      const dot2 = dots[i];
      const p2 = tools.proj(dot1, dot2, p);
      let pd = Number.POSITIVE_INFINITY;
      if (p2.x >= Math.min(dot1.x, dot2.x) && p2.x <= Math.max(dot1.x, dot2.x)) {
        pd = Math.hypot(p.x - p2.x, p.y - p2.y);
      }
      if (pd < small) {
        small = pd;
        point = p2;
      }
      const d1 = Math.hypot(p.x - dot1.x, p.y - dot1.y);
      if (d1 < small) {
        small = d1;
        point = dot1;
      }
      const d2 = Math.hypot(p.x - dot2.x, p.y - dot2.y);
      if (d2 < small) {
        small = d2;
        point = dot2;
      }
    }
    return {
      ...point,
      d: small,
    };
  },
  intersectionFull: (p0, p1, p2, p3) => {
    if (!tools.boxIntersection(p0, p1, p2, p3)) {
      return null;
    }
    const p = [
      DOMPoint.fromPoint(p0),
      DOMPoint.fromPoint(p1),
      DOMPoint.fromPoint(p2),
      DOMPoint.fromPoint(p3),
    ];
    const l1 = p[0].cross(p[1]);
    const l2 = p[2].cross(p[3]);
    const c = l1.cross(l2);
    const x = c.x / c.w;
    const y = c.y / c.w;
    // const m1 = (p0.y - p1.y) / (p0.x - p1.x || 10e-4);
    // const m2 = (p2.y - p3.y) / (p2.x - p3.x || 10e-4);
    // const x = (m1 * p0.x - p0.y - m2 * p3.x + p3.y) / (m1 - m2);
    // const y = m1 * (x - p0.x) + p0.y;
    const minx1 = Math.min(p0.x, p1.x);
    const miny1 = Math.min(p0.y, p1.y);
    const maxx1 = Math.max(p0.x, p1.x);
    const maxy1 = Math.max(p0.y, p1.y);
    const minx2 = Math.min(p2.x, p3.x);
    const miny2 = Math.min(p2.y, p3.y);
    const maxx2 = Math.max(p2.x, p3.x);
    const maxy2 = Math.max(p2.y, p3.y);
    if (
      x >= Math.max(minx1, minx2) &&
      x <= Math.min(maxx1, maxx2) &&
      y >= Math.max(miny1, miny2) &&
      y <= Math.min(maxy1, maxy2)
    ) {
      return { x, y };
    }
    return null;
  },
  boxIntersection: (p0, p1, p2, p3) => {
    const minx1 = Math.min(p0.x, p1.x);
    const miny1 = Math.min(p0.y, p1.y);
    const maxx1 = Math.max(p0.x, p1.x);
    const maxy1 = Math.max(p0.y, p1.y);
    const minx2 = Math.min(p2.x, p3.x);
    const miny2 = Math.min(p2.y, p3.y);
    const maxx2 = Math.max(p2.x, p3.x);
    const maxy2 = Math.max(p2.y, p3.y);
    return !(
      ((minx1 < minx2 && maxx1 < minx2) || (minx1 > maxx2 && maxx1 > maxx2)) &&
      ((miny1 < miny2 && maxy1 < miny2) || (miny1 > maxy2 && maxy1 > maxy2))
    );
  },
  intersectionPoly: (dots1, dots2) => {
    const res = [];
    if (!dots1 || !dots2 || dots1.length < 2 || dots2.length < 2) {
      return res;
    }
    for (let i = 0; i < dots1.length - 1; i++) {
      for (let j = 0; j < dots2.length - 1; j++) {
        const p = tools.intersectionFull(dots1[i], dots1[i + 1], dots2[j], dots2[j + 1]);
        if (p) {
          res.push(p);
        }
      }
    }
    return res;
  },
  toPolyline(f, args) {
    const m = new Map([
      [
        tools.dist2V,
        (x) => [
          { x, y: 0 },
          { x, y: 3000 },
        ],
      ],
      [
        tools.dist2H,
        (y) => [
          { x: 0, y },
          { x: 3000, y },
        ],
      ],
      [
        tools.dist2line,
        (...args) => {
          const b = tools.bigline(...args);
          return [
            { x: b[0][1], y: b[1][2] },
            { x: b[1][1], y: b[1][2] },
          ];
        },
      ],
      [tools.dist2polyline, (points) => points],
      [
        tools.dist2circle,
        (...args) => {
          const c = args[0];
          const r = args[1];
          const res = [];
          const n = (2 * π * r) / 10;
          const θ = (2 * π) / n;
          for (let α = 0; α < 2 * π; α += θ) {
            res.push({ x: c.x + r * Math.cos(α), y: c.y + r * Math.sin(α) });
          }
          return res;
        },
      ],
      [tools.dist2segment, (s, e) => [{ ...s }, { ...e }]],
    ]);
    return m.get(f)(...args);
  },
  snapcross(layers) {
    const polys = layers[1].map((desc) => tools.toPolyline(desc.f, desc.args));
    polys.forEach((poly1, i) => {
      polys.forEach((poly2, j) => {
        if (i == j) {
          return;
        }
        const x = tools.intersectionPoly(poly1, poly2);
        x?.forEach((point) => {
          layers[0].push({
            f: tools.dist2point,
            args: [point],
            φ: () => {
              layers[1][i].φ();
              layers[1][j].φ();
            },
          });
        });
      });
    });
  },
  /**
   * Process the point in order to snap it to the list of possible targets
   * @param {Layer[]} layers - Array of arrays of target descriptors.
   * @param {Point} point - Point to snap
   * @param {number} Δ - Threshold for snapping. Default is 5.
   * @returns {Object} Description of the snapping. Extension of the Point.
   */
  snapping(layers, point, Δ = 5) {
    const process = (a, l) => {
      const d = l.f(...l.args, point);
      if (d.d < a.d) {
        a.d = d.d;
        a.x = d.x;
        a.y = d.y;
        a.φ = l.φ || (() => {});
      }
      return a;
    };
    const doLayer = (i = 0) => {
      const res = { d: Infinity, φ: () => {}, ...point };
      if (!layers[i]) {
        return res;
      }
      layers[i].reduce(process, res);
      if (res.d < Δ) {
        return res;
      }
      return doLayer(i + 1);
    };
    return doLayer();
  },
  /**
   * Rotates a point around a center point (radians version)
   * @param {Point} cxy - Center point to rotate around
   * @param {Point} xy - Point to rotate
   * @param {number} angle - Rotation angle in radians
   * @returns {Point} Rotated point coordinates
   */
  rotateπ: (cxy, xy, θ) => {
    const cos = Math.cos(θ);
    const sin = Math.sin(θ);
    const x = cos * (xy.x - cxy.x) + sin * (xy.y - cxy.y) + cxy.x;
    const y = cos * (xy.y - cxy.y) - sin * (xy.x - cxy.x) + cxy.y;
    return { x, y };
  },
  findRoot: (f, fprime, init = 0, options = {}) => {
    let guess = init;
    const tolerance = options.tolerance || 1e-8;
    const ε = options.ε || 1e-13;
    const maxIterations = options.maxIterations || 20;

    for (let i = 0; i < maxIterations; ++i) {
      const denominator = fprime(guess);
      if (Math.abs(denominator) < ε) {
        return false;
      }

      result = guess - f(guess) / denominator;

      if (Math.abs(result - guess) < tolerance) {
        return result;
      }

      guess = result;
    }

    return false;
  },
};
export default tools;

/**
 * Calculates the squared magnitude (norm) of a 2D vector
 * @param {number[]} a - 2D vector as [x, y]
 * @returns {number} Squared magnitude of the vector
 */
function norm(a) {
  return a[0] * a[0] + a[1] * a[1];
}
/**
 * Normalizes a 2D vector in place (modifies the input array)
 * @param {number[]} a - 2D vector as [x, y] to normalize
 */
function normalize(a) {
  const mag = Math.sqrt(norm(a));
  if (a[0]) {
    a[0] /= mag;
  }
  if (a[1]) {
    a[1] /= mag;
  }
}

/**
 * Getter for the determinant of a 2D transformation matrix
 * @returns {number} The determinant of the matrix (a*d - b*c)
 */
Object.defineProperty(DOMMatrix.prototype, "det", {
  get: function () {
    const { a, b, c, d } = this;
    return a * d - b * c;
  },
});

/**
 * Decomposes a 2D transformation matrix into its component transformations
 * @returns {object} Object containing decomposed transformations:
 *   - dx: translation in x direction
 *   - dy: translation in y direction
 *   - scalex: scale factor in x direction
 *   - scaley: scale factor in y direction
 *   - shear: shear factor
 *   - rotate: rotation angle in radians
 *   - isSimple: true if transformation is simple (no shear, uniform scale or no rotation)
 *   - isSuperSimple: true if transformation is super simple (no shear, uniform scale, no rotation)
 *   - noRotation: true if there is no rotation or shear
 */
DOMMatrix.prototype.split = function () {
  const out = {};
  // translation
  out.dx = this.e;
  out.dy = this.f;

  // scale and shear
  const row = [
    [this.a, this.b],
    [this.c, this.d],
  ];
  out.scalex = Math.sqrt(norm(row[0]));
  normalize(row[0]);

  out.shear = row[0][0] * row[1][0] + row[0][1] * row[1][1];
  row[1] = [row[1][0] - row[0][0] * out.shear, row[1][1] - row[0][1] * out.shear];

  out.scaley = Math.sqrt(norm(row[1]));
  normalize(row[1]);
  out.shear /= out.scaley;

  if (this.det < 0) {
    out.scalex = -out.scalex;
  }

  // rotation
  const sin = row[0][1];
  const cos = row[1][1];
  if (cos < 0) {
    out.rotate = Math.acos(cos);
    if (sin < 0) {
      out.rotate = 2 * Math.PI - out.rotate;
    }
  } else {
    out.rotate = Math.asin(sin);
  }

  out.isSimple =
    !tools.round(out.shear, 9) &&
    (tools.round(out.scalex, 9) == tools.round(out.scaley, 9) || !out.rotate);
  out.isSuperSimple =
    !tools.round(out.shear, 9) &&
    tools.round(out.scalex, 9) == tools.round(out.scaley, 9) &&
    !out.rotate;
  out.noRotation = !tools.round(out.shear, 9) && !out.rotate;
  return out;
};

DOMPoint.prototype.cross = function (p2) {
  return new DOMPoint(
    this.y * p2.w - p2.y * this.w,
    p2.x * this.w - this.x * p2.w,
    0,
    p2.y * this.x - p2.x * this.y,
  );
};

DOMPoint.prototype.dot = function (p) {
  return this.x * p.x + this.y * p.y + this.z * p.z + this.w * p.w;
};

DOMPoint.prototype.plus = function (p) {
  this.x += p.x;
  this.y += p.y;
  this.z += p.z;
  this.w += p.w;
};

DOMPoint.prototype.minus = function (p) {
  this.x -= p.x;
  this.y -= p.y;
  this.z -= p.z;
  this.w -= p.w;
};

DOMPoint.prototype.times = function (a) {
  this.x *= a;
  this.y *= a;
  this.z *= a;
  this.w *= a;
};
