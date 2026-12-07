$(document).ready(function () {
  let scale = 1;
  let progress = 0;
  let opened = false;
  let dragging = false;
  let startX = 0;
  let startProgress = 0;
  let startedOpen = false;
  let started = false;
  let closeMouth = false;
  let mouthFrame = 0;
  let phase = "idle";
  let showTime = 0;
  let snapping = false;
  let snapTime = 0;
  let waterLevel = 0;
  let waterMode = "empty";
  let waterJetHeight = 0;
  let drainReach = 0;
  let backgroundClick = false;
  let clickX = 0;
  let clickY = 0;

  function setPhase(value) {
    phase = value;
    showTime = 0;
    $("#poster").attr("data-phase", value);
  }

  function drawMouth() {
    let visibleFrame = mouthFrame;
    if (closeMouth) {
      visibleFrame = 0;
    }
    $(".face-frame").css("opacity", "0");
    $("#face-" + visibleFrame).css("opacity", "1");
  }

  function setMouth(frame) {
    mouthFrame = frame;
    drawMouth();
  }

  function fitPoster() {
    scale = $("#viewport").width() / 1920;
    $("#poster").css("transform", "scale(" + scale + ")");
  }

  function drawPosition() {
    $("#left-person").css("left", -677 * progress + "px");
    $("#left-person").css("top", -2 + 2 * progress + "px");
    $("#scene").css("opacity", progress);
  }

  function faceAtHome() {
    return parseInt($("#left-person").css("left")) >= 0;
  }

  function drawWater() {
    $("#poster").attr("data-water-state", waterMode);
    $("#poster").attr("data-water-level", waterLevel);
    $("#water-inlet, .water-drain, #water-pool").css("display", "none");
    if (waterMode == "filling") {
      $("#water-inlet").css("display", "block");
      $("#water-inlet").css("height", waterJetHeight + "px");
    }
    if (waterLevel <= 0) {
      return;
    }
    $("#water-pool").css("display", "block");
    $("#water-pool").css("top", 460 - waterLevel + "px");
    $("#water-pool").css("height", waterLevel + "px");
    if (waterMode == "draining") {
      let overlap = waterLevel * 0.25;
      if (overlap > 30) {
        overlap = 30;
      }
      let drainTop = 460 - overlap;
      $(".water-drain").css("display", "block");
      $(".water-drain").css("top", drainTop + "px");
      $(".water-drain").css("height", (1080 - drainTop) * drainReach + "px");
    }
  }

  function updateWater() {
    if (!faceAtHome()) {
      waterMode = "empty";
      if (waterLevel > 0) {
        waterMode = "draining";
      }
      waterJetHeight = 0;
    } else if (waterMode == "draining") {
      waterMode = "empty";
      if (waterLevel > 0) {
        waterMode = "paused";
      }
      drainReach = 0;
    }
    if (waterMode == "filling") {
      let jetEnd = 460 - waterLevel * 0.35;
      if (waterJetHeight < jetEnd) {
        waterJetHeight += 18;
        if (waterJetHeight > jetEnd) {
          waterJetHeight = jetEnd;
        }
      } else {
        waterLevel += 1.5;
        waterJetHeight = 460 - waterLevel * 0.35;
        if (waterLevel >= 365) {
          waterLevel = 365;
          waterMode = "full";
          waterJetHeight = 0;
        }
      }
    } else if (waterMode == "draining") {
      waterLevel -= 1.8;
      drainReach += 0.06;
      if (drainReach > 1) {
        drainReach = 1;
      }
      if (waterLevel <= 0) {
        waterLevel = 0;
        waterMode = "empty";
        drainReach = 0;
      }
    }
    drawWater();
  }

  function fillWater() {
    if (!faceAtHome() || dragging || snapping || waterMode == "full" || waterMode == "filling" || waterMode == "draining") {
      return;
    }
    waterMode = "filling";
    waterJetHeight = 0;
    drainReach = 0;
    drawWater();
  }

  function resetShow() {
    started = false;
    closeMouth = false;
    $("#stairs").removeClass("building");
    $("#mouth-bridge").removeClass("visible");
    $("#ball, #ball-track").removeClass("falling rolling");
    setMouth(0);
    setPhase("idle");
  }

  function startShow() {
    if (started) {
      return;
    }
    started = true;
    closeMouth = false;
    setPhase("opening");
    setMouth(1);
  }

  function snapTo(target) {
    snapping = true;
    snapTime = 0;
    opened = target;
    progress = 0;
    closeMouth = true;
    if (target) {
      progress = 1;
      closeMouth = false;
    }
    drawMouth();
    $("#left-person, #scene").addClass("snapping");
    $("#left-person").attr("aria-expanded", target);
    drawPosition();
  }

  function finishDrag(cancelled) {
    if (!dragging) {
      return;
    }
    dragging = false;
    if (cancelled) {
      snapTo(startedOpen);
    } else if (startedOpen) {
      snapTo(progress > 1 / 3);
    } else {
      snapTo(progress >= 2 / 3);
    }
  }

  $("#left-hit").on("mousedown", function (event) {
    if (dragging || event.button != 0) {
      return;
    }
    event.preventDefault();
    snapping = false;
    progress = -parseInt($("#left-person").css("left")) / 677;
    $("#left-person, #scene").removeClass("snapping");
    drawPosition();
    dragging = true;
    startX = event.pageX;
    startProgress = progress;
    startedOpen = opened;
  });

  $(document).on("mousemove", function (event) {
    if (!dragging) {
      return;
    }
    let next = startProgress - (event.pageX - startX) / (677 * scale);
    if (next < 0) {
      next = 0;
    }
    if (next > 1) {
      next = 1;
    }
    if (next < progress) {
      closeMouth = true;
      drawMouth();
    }
    progress = next;
    drawPosition();
  });

  $(document).on("mouseup", function () {
    finishDrag(false);
  });

  $(document).on("mouseleave", function () {
    backgroundClick = false;
    finishDrag(true);
  });

  $("#left-person").on("keydown", function (event) {
    if (!dragging && (event.key == "ArrowLeft" || event.key == "ArrowRight")) {
      event.preventDefault();
      snapTo(event.key == "ArrowLeft");
    }
  });

  $("#poster").on("mousedown", function (event) {
    backgroundClick = event.target.id == "poster" && event.button == 0;
    clickX = event.pageX;
    clickY = event.pageY;
  });

  $("#poster").on("click", function (event) {
    let distanceX = event.pageX - clickX;
    let distanceY = event.pageY - clickY;
    if (backgroundClick && event.target.id == "poster" && distanceX > -6 && distanceX < 6 && distanceY > -6 && distanceY < 6) {
      fillWater();
    }
    backgroundClick = false;
  });

  $("#step-13").on("animationend", function () {
    if (phase == "building") {
      setPhase("closing-mouth");
      $("#mouth-bridge").removeClass("visible");
      setMouth(2);
    }
  });

  $("#ball").on("animationend", function () {
    if (phase == "falling") {
      $("#ball").removeClass("falling");
      $("#ball, #ball-track").addClass("rolling");
      setPhase("rolling");
    }
  });

  $(window).on("blur", function () {
    backgroundClick = false;
    finishDrag(true);
  });

  $(window).on("resize", function () {
    finishDrag(true);
    fitPoster();
  });

  setInterval(function () {
    if (snapping) {
      snapTime += 20;
      if (snapTime >= 500) {
        snapping = false;
        $("#left-person, #scene").removeClass("snapping");
        if (opened) {
          startShow();
        } else {
          resetShow();
        }
      }
    }
    if (phase == "opening") {
      showTime += 20;
      if (showTime == 220) {
        setMouth(2);
      } else if (showTime == 440) {
        setMouth(3);
      } else if (showTime >= 720) {
        setPhase("building");
        $("#mouth-bridge").addClass("visible");
        $("#stairs").addClass("building");
      }
    } else if (phase == "closing-mouth") {
      showTime += 20;
      if (showTime == 220) {
        setMouth(1);
      } else if (showTime == 440) {
        setMouth(0);
      } else if (showTime >= 720) {
        setPhase("falling");
        $("#ball").addClass("falling");
      }
    }
    if (waterMode == "filling" || waterMode == "draining" || ((dragging || snapping) && waterLevel > 0)) {
      updateWater();
    }
  }, 20);

  fitPoster();
  drawPosition();
});
