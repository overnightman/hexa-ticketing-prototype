const headPrompts = {
  center:"Bring your head back to center.",
  left:"Move your head left.",
  right:"Move your head right.",
  up:"Move your head up.",
  down:"Move your head down."
};
const headActionCount = 4;
const headActionSeconds = 3;

function simulateHeadMovement(report, complete) {
  let action = "center";
  let actionNumber = 0;
  let secondsLeft = 0;
  let timer;

  function tick() {
    if (secondsLeft === 0) {
      if (actionNumber === headActionCount) {
        complete();
        return;
      }
      const options = Object.keys(headPrompts).filter(choice => choice !== action);
      action = options[Math.floor(Math.random() * options.length)];
      actionNumber++;
      secondsLeft = headActionSeconds;
    }
    report(action,headPrompts[action],`Action ${actionNumber} of ${headActionCount} · ${secondsLeft}s left`);
    secondsLeft--;
    timer = setTimeout(tick,1000);
  }

  report(action,"Center your face in the preview and hold still.","");
  timer = setTimeout(tick,500);
  return () => clearTimeout(timer);
}
