const headGestures = [
  {motion:"shake",prompt:"Gently shake your head side to side.",seconds:3},
  {motion:"circle",prompt:"Trace a small circle with your nose.",seconds:4}
];

function simulateHeadMovement(report, complete) {
  const sequence = Math.random() < 0.5 ? headGestures : [...headGestures].reverse();
  let actionIndex = 0;
  let secondsLeft = sequence[0].seconds;
  let timer;

  function tick() {
    const {motion,prompt} = sequence[actionIndex];
    report(motion,prompt,`Action ${actionIndex + 1} of ${sequence.length} · ${secondsLeft}s left`);
    timer = setTimeout(() => {
      secondsLeft--;
      if (secondsLeft === 0) {
        actionIndex++;
        if (actionIndex === sequence.length) {
          complete();
          return;
        }
        secondsLeft = sequence[actionIndex].seconds;
      }
      tick();
    },1000);
  }

  tick();
  return () => clearTimeout(timer);
}
