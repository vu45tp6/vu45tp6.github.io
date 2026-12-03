(function (root) {
  const colorscale = [[0, '#b6c8d2'], [1, '#315f7c']];
  function quad(A, x) {
    let sum = 0;
    for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) sum += x[i] * A[i][j] * x[j];
    return sum;
  }
  function linspace(bound, count) { return Array.from({ length: count }, (_, i) => -bound + 2 * bound * i / (count - 1)); }
  function contour(axis, values, c) {
    const x = [], y = [], z = [];
    function triangle(points) {
      const crossings = [];
      function add(p) {
        if (!crossings.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-12)) crossings.push(p);
      }
      for (let i = 0; i < 3; i++) {
        const a = points[i], b = points[(i + 1) % 3];
        if (a[2] === c) add(a);
        if ((a[2] < c && b[2] > c) || (a[2] > c && b[2] < c)) {
          const t = (c - a[2]) / (b[2] - a[2]);
          add([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), c]);
        }
      }
      if (crossings.length === 2) {
        x.push(crossings[0][0], crossings[1][0], null);
        y.push(crossings[0][1], crossings[1][1], null); z.push(c, c, null);
      }
    }
    for (let i = 0; i < axis.length - 1; i++) for (let j = 0; j < axis.length - 1; j++) {
      const a = [axis[j], axis[i], values[i][j]], b = [axis[j + 1], axis[i], values[i][j + 1]],
        d = [axis[j], axis[i + 1], values[i + 1][j]], e = [axis[j + 1], axis[i + 1], values[i + 1][j + 1]];
      triangle([a, b, e]); triangle([a, e, d]);
    }
    return { type: 'scatter3d', mode: 'lines', x, y, z, line: { color: '#182e3d', width: 5 }, hoverinfo: 'skip' };
  }
  function zeroLevelData(bound, analysis, transform) {
    // Semidefinite zero levels are lower-dimensional sets; render them explicitly.
    if (!(analysis.inertia[0] && analysis.inertia[1])) {
      const nullColumns = analysis.eigenvalues.map((v, i) => Math.abs(v) <= analysis.tolerance ? i : -1).filter(i => i >= 0);
      const toX = y => transform ? transform.map(row => row.reduce((sum, v, j) => sum + v * y[j], 0)) : y;
      if (!nullColumns.length) return [{ type: 'scatter3d', mode: 'markers', x: [0], y: [0], z: [0], marker: { size: 5, color: '#276b77' } }];
      if (nullColumns.length === 1) {
        const points = [-bound, bound].map(t => toX([0, 0, 0].map((_, i) => i === nullColumns[0] ? t : 0)));
        return [{ type: 'scatter3d', mode: 'lines', x: points.map(p => p[0]), y: points.map(p => p[1]), z: points.map(p => p[2]), line: { width: 6, color: '#276b77' } }];
      }
      if (nullColumns.length === 2) {
        const axis = linspace(bound, 15);
        const points = axis.map(t => axis.map(s => {
          const y = [0, 0, 0]; y[nullColumns[0]] = s; y[nullColumns[1]] = t; return toX(y);
        }));
        return [{ type: 'surface', x: points.map(row => row.map(p => p[0])), y: points.map(row => row.map(p => p[1])), z: points.map(row => row.map(p => p[2])), colorscale, opacity: .7, showscale: false }];
      }
      return [];
    }
    return [];
  }
  function sliceData(G, free, offsets, c, bound) {
    const dimension = free.length;
    const fixed = offsets.slice(); free.forEach(i => fixed[i] = 0);
    const B = free.map(i => free.map(j => G[i][j]));
    const linear = free.map(i => 2 * G[i].reduce((sum, v, j) => sum + v * fixed[j], 0));
    const constant = quad(G, fixed);
    function value(coordinates) {
      return quad(B, coordinates) + linear.reduce((sum, coefficient, i) => sum + coefficient * coordinates[i], constant);
    }
    if (dimension === 2) {
      const axis = linspace(bound, 61), z = axis.map(y => axis.map(x => value([x, y])));
      return { data: [
        { type: 'surface', x: axis, y: axis, z, colorscale, opacity: .9, showscale: false, hovertemplate: '(%{x:.3g}, %{y:.3g})<br>q: %{z:.4g}<extra></extra>' },
        { type: 'surface', x: [-bound, bound], y: [-bound, bound], z: [[c, c], [c, c]], colorscale: [[0, '#b7b7b7'], [1, '#b7b7b7']], opacity: .25, showscale: false, hoverinfo: 'skip' },
        contour(axis, z, c)
      ] };
    }
    const analysis = MatrixLab.analyze(B);
    const tolerance = 100 * Number.EPSILON * Math.max(1, Math.abs(c), Math.abs(constant), ...B.flat().map(Math.abs), ...linear.map(Math.abs));
    // Complete the square to draw degenerate semidefinite level sets without sampling artifacts.
    if (!(analysis.inertia[0] && analysis.inertia[1])) {
      const center = [0, 0, 0];
      let compatible = true;
      for (let j = 0; j < 3; j++) {
        const projection = linear.reduce((sum, v, i) => sum + analysis.Q[i][j] * v, 0);
        if (Math.abs(analysis.eigenvalues[j]) <= analysis.tolerance) {
          if (Math.abs(projection) > tolerance) compatible = false;
        } else for (let i = 0; i < 3; i++) center[i] -= projection * analysis.Q[i][j] / (2 * analysis.eigenvalues[j]);
      }
      const level = c - constant - .5 * linear.reduce((sum, v, i) => sum + v * center[i], 0);
      if (compatible && Math.abs(level) <= tolerance) {
        if (analysis.inertia[2] === 3) return { data: [], allspace: true };
        const data = zeroLevelData(bound, analysis, analysis.Q);
        const shift = (array, amount) => array.map(v => Array.isArray(v) ? shift(v, amount) : v === null ? null : v + amount);
        data.forEach(trace => { trace.x = shift(trace.x, center[0]); trace.y = shift(trace.y, center[1]); trace.z = shift(trace.z, center[2]); });
        return { data };
      }
    }
    return quadricSurface(B, linear, constant, c, bound, analysis);
  }
  // Parameterize the canonical quadric itself. A fixed Cartesian grid can miss
  // a small ellipsoid or a hyperboloid's waist when the viewing box is large.
  function quadricSurface(B, linear, constant, c, bound, analysis) {
    const Q = analysis.Q, lambda = analysis.eigenvalues.map(v => Math.abs(v) <= analysis.tolerance ? 0 : v);
    const d = lambda.map((_, j) => linear.reduce((s, v, i) => s + Q[i][j] * v, 0));
    const center = lambda.map((v, j) => v ? -d[j] / (2 * v) : 0);
    const level = c - constant + lambda.reduce((s, v, j) => s + (v ? d[j] * d[j] / (4 * v) : 0), 0);
    const limits = lambda.map((_, j) => {
      const extent = bound * Q.reduce((s, row) => s + Math.abs(row[j]), 0);
      return [-extent - center[j], extent - center[j]];
    });
    const extent = j => Math.max(...limits[j].map(Math.abs));
    const active = lambda.map((v, j) => v ? j : -1).filter(j => j >= 0);
    const zero = lambda.map((v, j) => v ? -1 : j).filter(j => j >= 0);
    const tolerance = 100 * Number.EPSILON * Math.max(1, Math.abs(level), ...d.map(Math.abs));
    const data = [];
    const linearAxis = (j, count = 81) => Array.from({length: count}, (_, i) => limits[j][0] + (limits[j][1] - limits[j][0]) * i / (count - 1));
    function surface(a, b, coordinates) {
      const x = [], y = [], z = [];let visible = 0;
      for (const t of a) {
        const xx = [], yy = [], zz = [];
        for (const s of b) {
          const u = coordinates(t, s), point = Q.map(row => row.reduce((sum, v, j) => sum + v * (u[j] + center[j]), 0));
          if (point.every(v => Number.isFinite(v) && Math.abs(v) <= bound * (1 + 1e-10))) {xx.push(point[0]);yy.push(point[1]);zz.push(point[2]);visible++;}
          else {xx.push(null);yy.push(null);zz.push(null);}
        }
        x.push(xx);y.push(yy);z.push(zz);
      }
      if (visible) data.push({type:'surface',x,y,z,colorscale,showscale:false,opacity:.85,connectgaps:false,
        hovertemplate:'(%{x:.3g}, %{y:.3g}, %{z:.3g})<extra></extra>'});
    }
    const angles = Array.from({length: 97}, (_, i) => 2 * Math.PI * i / 96);
    const range = (a, b, n = 97) => Array.from({length:n}, (_, i) => a + (b - a) * i / (n - 1));
    // A linear term along a null direction yields a plane or a paraboloid.
    const pivot = zero.reduce((best, j) => best < 0 || Math.abs(d[j]) > Math.abs(d[best]) ? j : best, -1);
    if (pivot >= 0 && Math.abs(d[pivot]) > tolerance) {
      const free = [0,1,2].filter(j => j !== pivot);
      const axes = free.map(j => {
        let [lo, hi] = limits[j];
        if (active.length && active.every(k => Math.sign(lambda[k]) === Math.sign(lambda[active[0]])) && lambda[j]) {
          const cap = Math.sqrt((Math.abs(level) + zero.reduce((sum, k) => sum + Math.abs(d[k]) * extent(k), 0)) / Math.abs(lambda[j]));
          lo = Math.max(lo, -cap);hi = Math.min(hi, cap);
        }
        if (lo > hi) return [];
        const scale = Math.max(1e-6, Math.sqrt(Math.abs(level) / Math.max(Math.abs(lambda[j]), 1e-12)), (hi - lo) / 1000);
        return range(Math.asinh(lo / scale), Math.asinh(hi / scale)).map(t => scale * Math.sinh(t));
      });
      surface(axes[0], axes[1], (a,b) => {
        const u = [0,0,0];u[free[0]]=a;u[free[1]]=b;
        u[pivot]=(level - active.reduce((sum,j)=>sum+lambda[j]*u[j]*u[j],0) - zero.reduce((sum,j)=>j===pivot?sum:sum+d[j]*u[j],0))/d[pivot];
        return u;
      });
      return {data};
    }
    if (!active.length) return {data, allspace:Math.abs(level)<=tolerance};
    if (active.length === 1) {
      const j = active[0], squared = level / lambda[j];
      if (squared < 0) return {data};
      for (const sign of squared === 0 ? [1] : [-1,1]) surface(linearAxis(zero[0]), linearAxis(zero[1]), (a,b) => {
        const u=[0,0,0];u[j]=sign*Math.sqrt(squared);u[zero[0]]=a;u[zero[1]]=b;return u;
      });
      return {data};
    }
    if (level === 0) {
      const positive=active.filter(j=>lambda[j]>0),negative=active.filter(j=>lambda[j]<0);
      if (!positive.length || !negative.length) return {data}; // handled by the degenerate-level path
      if (active.length === 2) {
        const [a,b]=active, slope=Math.sqrt(-lambda[b]/lambda[a]);
        for (const sign of [-1,1]) surface(linearAxis(b),linearAxis(zero[0]),(s,t)=>{const u=[0,0,0];u[a]=sign*slope*s;u[b]=s;u[zero[0]]=t;return u;});
      } else {
        const pair=positive.length===2?positive:negative,axis=positive.length===1?positive[0]:negative[0];
        const radius=Math.sqrt(active.reduce((sum,j)=>sum+extent(j)**2*Math.abs(lambda[j]),0));
        for (const sign of [-1,1]) surface(range(0,radius),angles,(r,t)=>{const u=[0,0,0];u[pair[0]]=r*Math.cos(t)/Math.sqrt(Math.abs(lambda[pair[0]]));u[pair[1]]=r*Math.sin(t)/Math.sqrt(Math.abs(lambda[pair[1]]));u[axis]=sign*r/Math.sqrt(Math.abs(lambda[axis]));return u;});
      }
      return {data};
    }
    const positive=active.filter(j=>lambda[j]/level>0),negative=active.filter(j=>lambda[j]/level<0);
    const radius=j=>Math.sqrt(Math.abs(level/lambda[j]));
    if (!positive.length) return {data};
    if (!negative.length) {
      if (active.length===2) surface(linearAxis(zero[0]),angles,(a,t)=>{const u=[0,0,0];u[active[0]]=radius(active[0])*Math.cos(t);u[active[1]]=radius(active[1])*Math.sin(t);u[zero[0]]=a;return u;});
      else surface(range(0,Math.PI,65),angles,(s,t)=>[radius(0)*Math.sin(s)*Math.cos(t),radius(1)*Math.sin(s)*Math.sin(t),radius(2)*Math.cos(s)]);
    } else if (active.length===2) {
      const a=positive[0],b=negative[0],max=Math.asinh(extent(b)/radius(b));
      for(const sign of [-1,1])surface(linearAxis(zero[0]),range(-max,max),(z,t)=>{const u=[0,0,0];u[a]=sign*radius(a)*Math.cosh(t);u[b]=radius(b)*Math.sinh(t);u[zero[0]]=z;return u;});
    } else if (positive.length===2) {
      const [a,b]=positive,j=negative[0],max=Math.asinh(extent(j)/radius(j));
      surface(range(-max,max),angles,(s,t)=>{const u=[0,0,0];u[a]=radius(a)*Math.cosh(s)*Math.cos(t);u[b]=radius(b)*Math.cosh(s)*Math.sin(t);u[j]=radius(j)*Math.sinh(s);return u;});
    } else {
      const j=positive[0],[a,b]=negative,max=Math.asinh(Math.hypot(extent(a)/radius(a),extent(b)/radius(b)));
      for(const sign of [-1,1])surface(range(0,max),angles,(s,t)=>{const u=[0,0,0];u[a]=radius(a)*Math.sinh(s)*Math.cos(t);u[b]=radius(b)*Math.sinh(s)*Math.sin(t);u[j]=sign*radius(j)*Math.cosh(s);return u;});
    }
    return {data};
  }
  root.MatrixPlots = { sliceData };
})(globalThis);
