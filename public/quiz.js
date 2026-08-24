"use strict";

const role = new URLSearchParams(window.location.search).get("role") || "standalone";
const requestedQuiz = new URLSearchParams(window.location.search).get("quiz");
const quizType = ["ai", "solar", "sustainability", "makerspace"].includes(requestedQuiz) ? requestedQuiz : "ai";
const socket = role === "standalone" ? null : io();
document.body.classList.add(`quiz-${role}`);
document.body.classList.add(`quiz-theme-${quizType}`);

const aiQuestions = [
  {
    question: "Where does an AI answer actually get produced?",
    answers: ["Inside your phone only", "On physical computers in data centres", "Somewhere online with no hardware", "On satellites"],
    correct: 1,
    fact: "AI may feel invisible, but it relies on physical servers, networks, cooling equipment and electricity. Data centres used about 1.5% of global electricity in 2024."
  },
  {
    question: "Why can using AI involve water?",
    answers: ["AI models drink water", "Water can cool data centres and help generate electricity", "The internet is underwater", "AI converts data into water"],
    correct: 1,
    fact: "The water footprint depends strongly on cooling technology, the electricity grid, climate and where the computation happens."
  },
  {
    question: "Do all AI requests use roughly the same amount of energy?",
    answers: ["Yes", "No"],
    correct: 1,
    fact: "A simple text task can be much lighter: video generation, advanced reasoning and agentic tasks may use hundreds or thousands of times more energy per query."
  },
  {
    question: "Which is likely to use less electricity?",
    answers: ["Asking a short text question", "Generating an AI video", "Regenerating several videos", "Asking several AI systems the same thing"],
    correct: 0,
    fact: "Task type and complexity matter enormously; simple text is generally much lighter than intensive generation such as video."
  },
  {
    question: "What can change the environmental impact of exactly the same AI workload?",
    answers: ["Data-centre location", "How electricity is generated", "How servers are cooled", "All of the above"],
    correct: 3,
    fact: "Location matters because electricity generation, cooling methods, climate and server efficiency differ from place to place."
  },
  {
    question: "What is the best way to think about sustainable AI use?",
    answers: ["Never use AI", "AI has no environmental impact", "Use it purposefully and choose the right tool", "Generate as much as possible"],
    correct: 2,
    fact: "Efficiency is improving, but demand is rising: data-centre electricity use grew 17% in 2025, and AI-focused data centres grew even faster."
  }
];

const suppliedAiQuestions = [
  { question: "In 2024, data centres used roughly what share of the world's electricity?", answers: ["About 0.15%", "About 1.5%", "About 15%", "About 50%"], correct: 1, fact: "Data centres used roughly 1.5% of the world's electricity in 2024." },
  { question: "Which AI activity generally asks the computers to do the most work?", answers: ["Generating a detailed AI video", "Answering a short text question", "Displaying a saved sentence", "Opening a plain text file"], correct: 0, fact: "Generating detailed AI video generally requires far more computation than simple text tasks." },
  { question: "Why can an AI request have a water footprint even though your keyboard stays completely dry?", answers: ["Some data-centre cooling and electricity generation use water", "AI models are stored in water tanks", "Internet cables are filled with water", "Every AI prompt creates drinking water"], correct: 0, fact: "Some data-centre cooling systems and electricity generation processes use water." },
  { question: "Data-centre electricity demand changed sharply in 2025. According to the IEA, by roughly how much did it grow that year?", answers: ["1%", "5%", "17%", "70%"], correct: 2, fact: "According to the IEA, data-centre electricity demand grew by roughly 17% in 2025." },
  { question: "If the same AI workload runs in two different countries, can its environmental impact be different?", answers: ["Yes — electricity sources, cooling and infrastructure can differ", "No — identical software always has an identical footprint", "Only if the keyboards are different", "Only when the countries use different languages"], correct: 0, fact: "Electricity sources, cooling methods, climate and infrastructure vary by location." },
  { question: "Which statement best captures the slightly weird sustainability story of AI?", answers: ["AI uses energy, but it can also help improve efficiency in other systems", "AI uses no physical resources because it lives in the cloud", "AI is automatically sustainable whenever it answers quickly", "AI can only increase energy use and has no efficiency applications"], correct: 0, fact: "AI consumes physical resources, but it can also help other systems operate more efficiently." }
];

const solarQuestions = [
  { question: "It's cloudy at an Irish festival. What are the solar panels doing?", answers: ["Still generating electricity, but usually less", "Producing absolutely nothing until blue sky returns", "Automatically switching themselves to wind power", "Saving the cloudy daylight inside the glass"], correct: 0, fact: "Solar panels still generate on cloudy days, although usually at a lower output." },
  { question: "What kind of electricity comes directly from a typical solar PV panel?", answers: ["DC — direct current", "AC — alternating current", "Static electricity", "Lightning"], correct: 0, fact: "A typical solar PV panel produces direct current, or DC." },
  { question: "So what is the inverter doing while the solar-powered laser is running?", answers: ["Converting the panels' DC electricity into AC electricity", "Turning the laser beam into sunlight", "Making the solar panels follow the Sun", "Storing spare sunlight until tomorrow"], correct: 0, fact: "The inverter converts DC from the panels into AC used by most equipment." },
  { question: "According to SEAI, roughly what share of an Irish solar PV system's annual generation occurs from May to September?", answers: ["About 25%", "About 50%", "About 75%", "Exactly 100%"], correct: 2, fact: "Roughly 75% of annual generation occurs from May to September." },
  { question: "SEAI says about one square metre of silicon solar panels can produce roughly 150 W on a clear sunny day. What could that be enough to power?", answers: ["A laptop computer", "An entire music-festival main stage", "A passenger train", "A whole town"], correct: 0, fact: "Around 150 W can be enough to power a laptop computer." },
  { question: "Your panels are making more electricity than you're using right now. What can a solar system potentially do with the excess?", answers: ["Store it or export it to the electricity grid", "Push it back into the Sun", "Freeze it into electrical ice cubes", "Turn the solar panels off forever"], correct: 0, fact: "Excess solar electricity can be stored in a battery or exported to the grid." }
];

const sustainabilityQuestions = [
  { question: "Which food did people in a 2026 EPA survey most often say they throw away at home?", answers: ["Bread", "Chocolate", "Frozen peas", "Coffee beans"], correct: 0, fact: "Bread was the food respondents most often said they threw away at home." },
  { question: "How much food waste did Ireland generate in 2024, according to the latest EPA figures released in 2026?", answers: ["About 70,000 tonnes", "About 708,000 tonnes", "About 7 million tonnes", "About 70 million tonnes"], correct: 1, fact: "Ireland generated about 708,000 tonnes of food waste in 2024." },
  { question: "By July 2026, roughly how many bottles and cans had been returned through Ireland's Deposit Return Scheme since it launched?", answers: ["3.2 million", "32 million", "320 million", "More than 3.2 billion"], correct: 3, fact: "More than 3.2 billion bottles and cans had been returned by July 2026." },
  { question: "You buy a 1-litre drinks bottle covered by Ireland's Deposit Return Scheme. What deposit is normally charged?", answers: ["5 cent", "15 cent", "25 cent", "€1"], correct: 2, fact: "Containers over 500 ml and up to 3 litres normally carry a 25-cent deposit." },
  { question: "Ireland's new Circular Economy Strategy for 2026–2028 includes a pilot scheme aimed at making what more attractive?", answers: ["Repairing products", "Throwing products away sooner", "Replacing working devices every year", "Making recycling bins smaller"], correct: 0, fact: "The strategy includes a pilot intended to make product repair more attractive." },
  { question: "Ireland recycled what share of municipal waste in 2024, according to EPA figures released in 2026?", answers: ["About 23%", "About 43%", "About 73%", "About 93%"], correct: 1, fact: "Ireland recycled about 43% of municipal waste in 2024." }
];

const makerspaceQuestions = [
  { question: "A giant festival banner survives the weekend and becomes a set of colourful tote bags. What just happened?", answers: ["Upcycling", "Composting", "Landfilling", "Mining"], correct: 0, fact: "Turning a discarded banner into useful tote bags is upcycling." },
  { question: "Which one is upcycling rather than conventional recycling?", answers: ["Turning an old skateboard deck into a wall clock", "Melting aluminium cans to make new aluminium", "Pulverising glass into raw material for new glass", "Pulping paper to manufacture new paper"], correct: 0, fact: "The skateboard keeps much of its form while gaining a new use." },
  { question: "Your jeans have reached the end of their career as trousers. Which makerspace idea gives them a believable second career?", answers: ["Turn the denim into a tool roll or small bag", "Send them to landfill immediately", "Convert them into petrol at the sewing machine", "Store them forever because reuse requires no changes"], correct: 0, fact: "Durable denim can be remade into a tool roll, pouch or bag." },
  { question: "What does “design for disassembly” mean?", answers: ["Making something easier to take apart so parts or materials can be reused", "Designing something to fall apart the first time it is used", "Making every product from one enormous piece", "Removing the instructions before selling a product"], correct: 0, fact: "Design for disassembly helps parts and materials be recovered, repaired or reused." },
  { question: "You have a broken wooden chair with one damaged leg but everything else is sound. Which option preserves the most of the existing chair?", answers: ["Repair or replace the damaged leg", "Shred the entire chair into wood fibre", "Burn the entire chair for energy", "Throw the entire chair away"], correct: 0, fact: "Repairing the leg preserves nearly all of the chair and its embodied materials." },
  { question: "Which sentence sounds most like a makerspace approach to an unwanted object?", answers: ["What else could this become?", "Where is the nearest bin?", "Can I buy exactly the same thing again?", "Can I make sure nobody ever takes it apart?"], correct: 0, fact: "Makerspaces encourage creative reuse, repair and experimentation." }
];

const quizConfigs = {
  ai: { questions: suppliedAiQuestions, eyebrow: "AI Sustainability Challenge", title: "🤖 AI: Behind the Prompt", subtitle: "Energy • Water • Data Centres • Choices", welcome: "Six questions about AI's physical footprint", prize: "AI SUSTAINABILITY CHAMPION", design: "AI SUSTAINABILITY 2026", slug: "ai-sustainability", initials: "AI" },
  solar: { questions: solarQuestions, eyebrow: "Solar Challenge", title: "☀️ Solar: Powered by Daylight", subtitle: "Panels • Power • Inverters • Storage", welcome: "Six bright questions about solar power", prize: "SOLAR CHAMPION", design: "SOLAR CHAMPION 2026", slug: "solar", initials: "PV" },
  sustainability: { questions: sustainabilityQuestions, eyebrow: "Sustainability Challenge", title: "🌍 The Surprisingly Tricky One", subtitle: "Food • Waste • Repair • Recycling", welcome: "Six questions about sustainability in Ireland", prize: "SUSTAINABILITY CHAMPION", design: "SUSTAINABILITY 2026", slug: "sustainability", initials: "GO" },
  makerspace: { questions: makerspaceQuestions, eyebrow: "Upcycling Challenge", title: "🛠️ Makerspace Remix", subtitle: "Reuse • Repair • Remake • Imagine", welcome: "Six questions about making waste useful", prize: "MAKERSPACE CHAMPION", design: "MAKERSPACE REMIX 2026", slug: "makerspace", initials: "DIY" }
};
const config = quizConfigs[quizType];
const questions = config.questions;

if (quizType === "ai") {
  document.getElementById("quizEyebrow").textContent = "AI Sustainability Challenge";
  document.getElementById("quizTitle").textContent = "🤖 AI: What’s behind the prompt?";
  document.getElementById("quizSubtitle").textContent = "Energy • Water • Data Centres • Choices";
  document.getElementById("welcomeTitle").textContent = "Six questions about AI’s physical footprint";
  document.getElementById("prizeTitle").textContent = "AI SUSTAINABILITY CHAMPION";
}

document.getElementById("quizEyebrow").textContent = config.eyebrow;
document.getElementById("quizTitle").textContent = config.title;
document.getElementById("quizSubtitle").textContent = config.subtitle;
document.getElementById("welcomeTitle").textContent = config.welcome;
document.getElementById("prizeTitle").textContent = config.prize;

const panels = {
  start: document.getElementById("startPanel"),
  question: document.getElementById("questionPanel"),
  result: document.getElementById("resultPanel")
};
const progressPill = document.getElementById("progressPill");
const questionCount = document.getElementById("questionCount");
const questionText = document.getElementById("questionText");
const answers = document.getElementById("answers");
const feedback = document.getElementById("feedback");
const nextButton = document.getElementById("nextQuestion");
const initialsInput = document.getElementById("initials");
const previewInitials = document.getElementById("previewInitials");
const downloadButton = document.getElementById("downloadDesign");

let questionIndex = 0;
let score = 0;
let answered = false;

function showPanel(name) {
  Object.entries(panels).forEach(([key, panel]) => panel.classList.toggle("hidden", key !== name));
}

function sendAction(action) {
  if (socket) socket.emit("quiz:action", action);
}

function startQuiz(emit = true) {
  questionIndex = 0;
  score = 0;
  answered = false;
  initialsInput.value = "";
  previewInitials.textContent = config.initials;
  downloadButton.disabled = true;
  showPanel("question");
  renderQuestion();
  if (emit) sendAction({ type: "start" });
}

function renderQuestion() {
  const item = questions[questionIndex];
  answered = false;
  progressPill.textContent = `${questionIndex + 1} / ${questions.length}`;
  questionCount.textContent = `Question ${questionIndex + 1} of ${questions.length}`;
  questionText.textContent = item.question;
  feedback.className = "feedback hidden";
  nextButton.classList.add("hidden");
  answers.innerHTML = "";

  item.answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.className = "answer-button";
    button.textContent = answer;
    button.addEventListener("click", () => chooseAnswer(index));
    answers.appendChild(button);
  });
}

function chooseAnswer(selected, emit = true) {
  if (answered) return;
  answered = true;
  const item = questions[questionIndex];
  const correct = selected === item.correct;
  if (correct) score += 1;

  [...answers.children].forEach((button, index) => {
    button.disabled = true;
    if (index === item.correct) button.classList.add("correct");
    if (index === selected && !correct) button.classList.add("incorrect");
  });

  feedback.textContent = `${correct ? "Correct!" : "Not quite."} ${item.fact}`;
  feedback.className = `feedback ${correct ? "correct" : "incorrect"}`;
  nextButton.textContent = questionIndex === questions.length - 1 ? "See my result" : "Next question";
  nextButton.classList.remove("hidden");
  if (emit) sendAction({ type: "answer", selected });
}

function nextQuestion(emit = true) {
  questionIndex += 1;
  if (questionIndex < questions.length) renderQuestion();
  else showResult();
  if (emit) sendAction({ type: "next" });
}

function showResult() {
  const won = score > 4;
  showPanel("result");
  progressPill.textContent = "Complete";
  document.getElementById("resultIcon").textContent = won ? "🏆" : "🌍";
  document.getElementById("scoreHeading").textContent = `${score} / ${questions.length}`;
  document.getElementById("scoreMessage").textContent = won
    ? `Brilliant work — you unlocked a personalised ${config.prize.toLowerCase()} oval!`
    : "Good effort! You need 5 correct answers to unlock an oval. Have another go.";
  document.getElementById("winnerArea").classList.toggle("hidden", !won);
  if (won) initialsInput.focus();
}

function cleanInitials(value) {
  return value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
}

function updateInitials(emit = true) {
  const initials = cleanInitials(initialsInput.value);
  initialsInput.value = initials;
  previewInitials.textContent = initials || config.initials;
  downloadButton.disabled = initials.length < 2;
  if (emit) sendAction({ type: "initials", value: initials });
}

function downloadDesign() {
  const initials = cleanInitials(initialsInput.value);
  if (initials.length < 2) return;
  const designLabel = config.design;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80mm" height="50mm" viewBox="0 0 800 500">
  <ellipse cx="400" cy="250" rx="385" ry="235" fill="none" stroke="black" stroke-width="10"/>
  <path d="M185 290c-75-35-80-115-25-150 5 54 32 88 79 103M615 290c75-35 80-115 25-150-5 54-32 88-79 103" fill="none" stroke="black" stroke-width="9" stroke-linecap="round"/>
  <text x="400" y="280" text-anchor="middle" font-family="Arial,sans-serif" font-size="190" font-weight="700">${initials}</text>
  <text x="400" y="390" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" letter-spacing="6">${designLabel}</text>
</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${config.slug}-${initials}.svg`;
  link.click();
  URL.revokeObjectURL(url);
}

document.getElementById("startQuiz").addEventListener("click", () => startQuiz());
document.getElementById("restartQuiz").addEventListener("click", () => {
  startQuiz(false);
  sendAction({ type: "restart" });
});
nextButton.addEventListener("click", () => nextQuestion());
initialsInput.addEventListener("input", () => updateInitials());
downloadButton.addEventListener("click", downloadDesign);
document.getElementById("returnButton").addEventListener("click", () => {
  if (socket) socket.emit("quiz:return");
  else window.location.href = "/";
});

if (socket) {
  socket.on("quiz:action", action => {
    if (action.type === "start" || action.type === "restart") startQuiz(false);
    if (action.type === "answer") chooseAnswer(Number(action.selected), false);
    if (action.type === "next") nextQuestion(false);
    if (action.type === "initials") {
      initialsInput.value = cleanInitials(action.value || "");
      updateInitials(false);
    }
  });
  socket.on("experience:return", () => {
    window.location.href = role === "controller" ? "/controller" : "/display";
  });
}
