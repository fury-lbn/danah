(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const questions = [
    {text:"متى بدت علاقة حبنا أنا وياج؟", options:["2026/7/25","2026/7/30","2026/8/15","2026/9/1"], correct:1},
    {text:"كم مرة تعاركنا ووصلت للنهاية؟", options:["مرة وحدة","مرتين","3 مرات","5 مرات"], correct:2,
     message:"احبك لاتزعلي مني انا اخاف عليك اكثر من روحي"},
    {text:"كم تتوقعين نسبة حبي إلج؟", options:["50%","75%","90%","100%"], correct:3},
    {text:"كم مرة گلتلج أحبج؟", options:["100 مرة","500 مرة","مليار مرة","10 آلاف مرة"], correct:2},
    {text:"تاريخ ميلادي متى؟", options:["2007/9/7","2007/9/17","2006/9/17","2007/7/17"], correct:1},
    {text:"شنو أكثر شي أحبه؟", options:["الدولمة","السيارات","دانـه","الألعاب"], correct:2},
    {text:"شنو حلمي؟", options:["آيفون 18 برو ماكس","سيارة أحلامي","أسافر حول العالم","تزوجني"], correct:3},
    {text:"شنو أكثر أغنية عراقية أحبها؟", options:["أكول للروح هنيالي","المسافر – راشد الماجد","كل سنة حبك أظل","يمكن أرجعلك"], correct:3},
    {text:"شو أكثر كلمة أقولها؟", options:["للزمن","صدك عود","لا لا لا","والعباس"], correct:3},
    {text:"شنو أكثر مسبة أقولها؟", options:["انجبي","دزي امها","اسكتي","ولج كافي"], correct:0}
  ];
  const stage = byId("stage-quiz");
  const questionCard = byId("quiz-question-card");
  const resultCard = byId("quiz-result-card");
  const optionList = byId("quiz-options");
  const feedback = byId("quiz-feedback");
  const next = byId("quiz-next");
  let index = 0, score = 0, answered = false, started = false, resultVisible = false, continued = false;

  function updateProgress(completed) {
    byId("quiz-progress").setAttribute("aria-valuenow", String(completed));
    byId("quiz-progress-fill").style.width = (completed / questions.length * 100) + "%";
  }
  function displayQuestion() {
    answered = false;
    const q = questions[index];
    byId("quiz-counter").textContent = (index+1) + " / " + questions.length;
    byId("question-text").textContent = q.text;
    updateProgress(index);
    feedback.textContent = "";
    feedback.className = "quiz-feedback";
    next.hidden = true;
    optionList.replaceChildren();
    q.options.forEach((text,i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-option";
      button.setAttribute("aria-label", text);
      const label = document.createElement("span");
      label.dir = "auto";
      label.textContent = text;
      const mark = document.createElement("span");
      mark.className = "quiz-option-mark";
      mark.setAttribute("aria-hidden","true");
      button.append(label,mark);
      button.addEventListener("click", event => { event.stopPropagation(); choose(i); });
      optionList.appendChild(button);
    });
    next.textContent = index===questions.length-1 ? "شوفي النتيجة" : "السؤال الجاي";
    stage.scrollTop = 0;
  }
  function choose(choice) {
    if (answered || resultVisible || !started) return;
    answered = true;
    const q = questions[index];
    const correct = choice===q.correct;
    if(correct) score++;
    Array.from(optionList.children).forEach((button,i) => {
      button.disabled = true;
      if(i===q.correct) {
        button.classList.add("correct");
        button.lastElementChild.textContent="✓";
      }
      else if(i===choice) {
        button.classList.add("wrong");
        button.lastElementChild.textContent="×";
      }
    });
    feedback.classList.add(correct ? "is-correct" : "is-wrong");
    feedback.textContent = correct ? (q.message || "صح يا بعد گلبي! ♥") : "مو هذا الجواب، الصحيحة موضّحة إلج.";
    updateProgress(index+1);
    next.hidden = false;
  }
  function showResult() {
    resultVisible = true;
    questionCard.hidden = true;
    resultCard.hidden = false;
    byId("quiz-score").textContent = score + " / " + questions.length;
    byId("score-circle").style.setProperty("--score",String(score/questions.length*100));
    const won = score>=7;
    byId("quiz-result-title").textContent = won ? "تعرفيني يا بعد گلبي ♥" : "للأسف ما تعرفيني";
    byId("quiz-result-subtitle").textContent = score===questions.length ? "10 من 10، فدوة إلج يا دانـه!" : won ? "حبيبتي، أحبج بكل الأحوال." : "بس هم أحبج يا بعد روحي.";
    stage.scrollTop = 0;
  }
  function continueStory() {
    if(!resultVisible || continued) return;
    continued = true;
    document.dispatchEvent(new CustomEvent("christmas:next-step"));
  }
  next.addEventListener("click", event => {
    event.stopPropagation();
    if (!answered) return;
    if(index+1===questions.length) showResult();
    else { index++; displayQuestion(); }
  });
  stage.addEventListener("click", continueStory);
  byId("quiz-continue").addEventListener("click", continueStory);
  document.addEventListener("christmas:quiz-stage", () => {
    if(started) return;
    started = true;
    questionCard.hidden = false;
    resultCard.hidden = true;
    displayQuestion();
  });
})();
