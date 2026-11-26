const headTargets = {
  center:{x:0,y:0,prompt:"Bring your head back to center."},
  left:{x:-1,y:0,prompt:"Move your head left."},
  right:{x:1,y:0,prompt:"Move your head right."},
  up:{x:0,y:-1,prompt:"Move your head up."},
  down:{x:0,y:1,prompt:"Move your head down."}
};
const headActionCount = 4;
const headResponseMs = 3000;
let classifyFace;

function nextHeadAction(previous) {
  const options = Object.keys(headTargets).filter(action => action !== previous);
  const [choice] = crypto.getRandomValues(new Uint8Array(1));
  return options[choice % options.length];
}

function headTargetReached(action, position, center, shift) {
  const target = headTargets[action];
  const dx = (position.x - center.x) / shift.x;
  const dy = (position.y - center.y) / shift.y;
  const horizontal = target.x === 0 ? Math.abs(dx) <= 0.7 : dx * target.x >= 1;
  const vertical = target.y === 0 ? Math.abs(dy) <= 0.7 : dy * target.y >= 1;
  return horizontal && vertical;
}

function watchHeadMovement(video, report, complete) {
  const stream = video.srcObject;
  const [track] = stream?.getVideoTracks() ?? [];
  const videoWidth = video.videoWidth;
  const videoHeight = video.videoHeight;
  if (!track || !videoWidth || !videoHeight) throw new Error("Waiting for camera frames");
  const scale = Math.min(1,192 / Math.max(videoWidth,videoHeight));
  const width = Math.round(videoWidth * scale);
  const height = Math.round(videoHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d",{willReadFrequently:true});
  if (!context) throw new Error("Camera frame processing is unavailable");

  const pixels = new Uint8Array(width * height);
  const frame = {pixels,nrows:height,ncols:width,ldim:width};
  const shortSide = Math.min(width,height);
  const options = {shiftfactor:0.10,scalefactor:1.15,minsize:Math.max(16,Math.round(shortSide * 0.18)),maxsize:shortSide * 0.9};
  classifyFace ??= pico.unpack_cascade(Uint8Array.from(atob("/* PICO_FACE_MODEL */"),char => char.charCodeAt(0)));
  const startedAt = performance.now();
  let deadline = startedAt + 15000;
  let lastFrameAt = startedAt;
  let lastFrameNumber = -1;
  let lastFaceAt = startedAt;
  let lastFace;
  let center, shift, action;
  let completed = 0;
  let stableFrames = 0;
  let crowdedFrames = 0;
  let hint = "";
  let timer;

  function readFaces() {
    context.drawImage(video,0,0,width,height);
    const rgba = context.getImageData(0,0,width,height).data;
    for (let index = 0; index < pixels.length; index++) {
      const offset = index * 4;
      pixels[index] = 0.299 * rgba[offset] + 0.587 * rgba[offset+1] + 0.114 * rgba[offset+2];
    }
    const candidates = pico.run_cascade(frame,classifyFace,options);
    return pico.cluster_detections(candidates,0.2).filter(face => face[3] >= 15);
  }

  function sample(now) {
    const videoTracks = stream.getVideoTracks();
    if (video.srcObject !== stream || videoTracks.length !== 1 || videoTracks[0] !== track ||
        track.readyState !== "live" || video.videoWidth !== videoWidth || video.videoHeight !== videoHeight) {
      track.stop();
      finish(false,"The camera feed changed during the check. Try a new sequence.");
      return;
    }
    if (now >= deadline) {
      finish(false,action ? "Time’s up. Try a new sequence." : "Center your face and try again.");
      return;
    }
    const frameNumber = video.getVideoPlaybackQuality?.().totalVideoFrames ?? video.currentTime;
    if (track.muted || !track.enabled || video.readyState < 2 || frameNumber === lastFrameNumber) {
      if (now - lastFrameAt >= 1200) finish(false,"The camera feed stopped updating. Try a new sequence.");
      return;
    }
    lastFrameNumber = frameNumber;
    lastFrameAt = now;

    const faces = readFaces();
    crowdedFrames = faces.length > 1 ? crowdedFrames + 1 : 0;
    if (faces.length !== 1) {
      stableFrames = 0;
      hint = faces.length ? "Keep just one face in the preview." : "Keep your face in view.";
      if (action && (crowdedFrames >= 2 || now - lastFaceAt >= 1000)) {
        finish(false,faces.length ? "More than one face was detected. Try a new sequence." :
          "Your face left the preview. Try a new sequence.");
      }
      return;
    }
    hint = "";
    const [row,column,size] = faces[0];
    const face = {x:1 - column / width,y:row / height,size}; // Match the mirrored preview.
    if (action && lastFace && now - lastFaceAt <= 350) {
      const jump = Math.hypot(face.x - lastFace.x,face.y - lastFace.y);
      const sizeChange = Math.max(size,lastFace.size) / Math.min(size,lastFace.size);
      if (jump > 0.32 || sizeChange > 1.85) {
        finish(false,"The face position changed abruptly. Move smoothly and try a new sequence.");
        return;
      }
    }
    lastFace = face;
    lastFaceAt = now;

    const inPosition = action ? headTargetReached(action,face,center,shift) :
      Math.abs(face.x - 0.5) <= 0.16 && Math.abs(face.y - 0.5) <= 0.18;
    stableFrames = inPosition ? stableFrames + 1 : 0;
    if (stableFrames < 2) return;

    if (!action) {
      center = face;
      shift = {
        x:Math.max(0.08,Math.min(0.14,0.32 * size / width)),
        y:Math.max(0.07,Math.min(0.13,0.28 * size / height))
      };
    } else {
      completed++;
      if (completed === headActionCount) {
        finish(true);
        return;
      }
    }
    action = nextHeadAction(action ?? "center");
    deadline = now + headResponseMs;
    stableFrames = 0;
  }

  function showPrompt(now) {
    const prompt = action ? headTargets[action].prompt : "Center your face in the preview and hold still.";
    const seconds = Math.max(0,Math.ceil((deadline - now) / 1000));
    const timing = action ? `Action ${completed + 1} of ${headActionCount} · ${seconds}s left` : "";
    report(action ?? "center",hint || prompt,timing);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    canvas.width = 0;
    pixels.fill(0);
  }

  function finish(passed,message) {
    stop();
    complete(passed,message);
  }

  timer = setInterval(() => {
    const now = performance.now();
    try {
      sample(now);
    } catch {
      if (timer !== null) finish(false,"The camera frames couldn’t be read. Try again.");
    }
    if (timer !== null) showPrompt(now);
  },125);
  showPrompt(startedAt);
  return stop;
}
