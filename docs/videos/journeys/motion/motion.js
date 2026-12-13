const canvas = document.querySelector('canvas');
const options = new URLSearchParams(location.search);
const capturing = options.has('capture');
const tau = 2 * Math.PI;
const { sin, cos } = Math;

// Invert the rigid transform of each object to sample the scene in its local frame.
function frame(x, y, z, pitch, yaw, roll) {
  const a = cos(pitch), b = sin(pitch);
  const c = cos(yaw), d = sin(yaw);
  const e = cos(roll), f = sin(roll);
  const u = [e*c, f*c, -d];
  const v = [e*d*b-f*a, f*d*b+e*a, c*b];
  const w = [e*d*a+f*b, f*d*a-e*b, c*a];
  const offset = r => -x*r[0]-y*r[1]-z*r[2];
  return [
    u[0], v[0], w[0], 0,
    u[1], v[1], w[1], 0,
    u[2], v[2], w[2], 0,
    offset(u), offset(v), offset(w), 1,
  ];
}

function sceneAt(seconds) {
  const t = seconds*tau/8;
  const drift = sin(t - .8);
  const lift = Math.pow(.5 + .5*cos(t + .32), 4);
  const angle = t + .62;
  const hero = frame(-.04, .05*sin(t+.25), 0, -.20 + .06*drift, -.1 + .57*drift, .055 + .16*cos(t));
  const ticket = frame(-1.04 + .09*drift, 1.57 + .055*sin(t+.85), -1.06, -.34, .32*cos(t), .33 + .18*drift);
  const stub = frame(.72 - .065*drift, -1.13 - .04*sin(t), .86, .12, .36*cos(t), -.24 + .08*sin(t));
  const orbit = frame(0, 0, -1.7, -.22 + .1*drift, -.26, .13*sin(t));
  return new Float32Array([
    canvas.width, canvas.height, 6.4 + .24*cos(t+.4), lift*.12,
    ...hero, ...ticket, ...stub, ...orbit,
    1.98*cos(angle), 1.98*sin(angle), 1.98*cos(angle+2.87), 1.98*sin(angle+2.87)
  ]);
}

async function prepare() {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw Error('WebGPU unavailable');
  const device = await adapter.requestDevice();
  const { vendor, architecture, isFallbackAdapter } = adapter.info;
  const context = canvas.getContext('webgpu');
  const format = navigator.gpu.getPreferredCanvasFormat();
  const scale = capturing ? Number(options.get('capture')) : .75;
  canvas.width = Math.round(960*scale);
  canvas.height = Math.round(1080*scale);
  context.configure({ device, format, alphaMode:'opaque' });
  const module = device.createShaderModule({ code:stage });
  const report = await module.getCompilationInfo();
  for (const m of report.messages) {
    if (m.type === 'error') throw Error(`WGSL line ${m.lineNum}: ${m.message}`);
  }
  const pipeline = await device.createRenderPipelineAsync({
    layout:'auto',
    vertex:{ module, entryPoint:'vertex' },
    fragment:{ module, entryPoint:'fragment', targets:[{format}] }
  });
  const svg = document.querySelector('#print').content.firstElementChild;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML);
  await img.decode();
  const art = await createImageBitmap(img);
  const size = [art.width, art.height];
  const ink = device.createTexture({
    size, format:'rgba8unorm',
    usage:GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
  });
  device.queue.copyExternalImageToTexture({source:art}, {texture:ink}, size);
  art.close();
  const data = device.createBuffer({
    size:sceneAt(0).byteLength, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.UNIFORM
  });
  const group = device.createBindGroup({
    layout:pipeline.getBindGroupLayout(0),
    entries:[
      { binding:0, resource:{buffer:data} },
      { binding:1, resource:ink.createView() },
      { binding:2, resource:device.createSampler({magFilter:'linear', minFilter:'linear'}) },
    ]
  });

  function draw(seconds) {
    device.queue.writeBuffer(data, 0, sceneAt(seconds));
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments:[{
        view:context.getCurrentTexture().createView(),
        clearValue:{r:0,g:0,b:0,a:1}, loadOp:'clear', storeOp:'store'
      }]
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0,group);
    pass.draw(3);
    pass.end();
    device.queue.submit([encoder.finish()]);
  }
  if (capturing) {
    window.render = seconds => {
      draw(seconds);
      return canvas.toDataURL('image/png').split(',')[1];
    };
  } else {
    const start = performance.now();
    function animate(now) {
      draw((now-start)/1000);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }
  return { vendor, architecture, isFallbackAdapter, format, size:[canvas.width, canvas.height] };
}

window.ready = prepare().catch(error => {
  if (capturing) throw error;
  console.warn(error);
  const video = document.querySelector('video');
  canvas.hidden = true;
  video.hidden = false;
  video.src = 'intro.mp4';
  video.play();
});
