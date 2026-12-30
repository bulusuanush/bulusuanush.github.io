// The cover and the calculator are two views of the same two numbers: the
// price and the attempts per approval. The assumptions come from
// src/_data/visuals/revenue-split.json.
(() => {
  const model = JSON.parse(document.querySelector("[data-split]").dataset.split);
  const start = { price: model.price, attempts: model.attempts };
  let now = { ...start };

  const squares = document.querySelectorAll(".squares i");
  const inputs = document.querySelectorAll("[data-set]");
  const rupees = (n) => `${n < 0 ? "−" : ""}₹${Math.abs(n)}`;
  const show = (name, text) => document.querySelectorAll(`[data-value="${name}"]`).forEach((e) => { e.textContent = text; });
  const attemptsText = (n) => `${n} ${n === 1 ? "attempt" : "attempts"}`;

  function draw() {
    const { price, attempts } = now;
    const cost = model.reviewAndDelivery + model.perAttempt * attempts;
    const saved = model.invoice - price;
    const contribution = price - cost;
    const volume = price === model.invoice ? "0%" : `+${((model.invoice / price - 1) * 100).toFixed(1)}%`;
    const lossFrom = Math.floor((price - model.reviewAndDelivery) / model.perAttempt) + 1;

    // From the last square upwards: delivery cost, what you keep, what the client saves.
    // When delivery costs more than the price, you pay for part of the client's saving.
    squares.forEach((square, i) => {
      const rupee = model.invoice - i;
      square.className = rupee <= Math.min(cost, price) ? "cost" : rupee <= price ? "kept" : rupee <= cost ? "lost" : "";
    });
    document.querySelector(".split-cover").classList.toggle("at-a-loss", contribution < 0);

    show("price", rupees(price));
    show("attempts", attempts);
    show("saved", rupees(saved));
    show("cost", rupees(cost));
    show("contribution", rupees(contribution));
    show("volume", volume);
    show("attempt-cost", `${rupees(model.perAttempt * attempts)} for ${attemptsText(attempts)}`);
    show("reading", contribution < 0
      ? `You pay for ${rupees(-contribution)} of the client’s saving.`
      : "Contribution excludes fixed costs, so it isn’t profit.");
    show("note", `At ${rupees(price)}, contribution turns negative at attempt ${lossFrom}. ${price === model.invoice
      ? "Revenue holds at today’s volume."
      : `To match today’s revenue, approvals must rise by ${volume.slice(1)}. Can review teams absorb that volume?`}`);

    // Screen readers hear the result with each change to a slider.
    const result = `Client saves ${rupees(saved)}, delivery costs ${rupees(cost)}, contribution ${rupees(contribution)}`;
    inputs.forEach((input) => {
      input.value = now[input.dataset.set];
      input.setAttribute("aria-valuetext", `${input.dataset.set === "price" ? rupees(price) : attemptsText(attempts)}. ${result}`);
      input.style.setProperty("--at", `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
    });
  }

  inputs.forEach((input) => input.addEventListener("input", () => {
    now[input.dataset.set] = Number(input.value);
    draw();
  }));
  document.querySelector("[data-reset]")?.addEventListener("click", () => {
    now = { ...start };
    draw();
  });
  document.querySelector("[data-open-calculator]")?.addEventListener("click", (event) => {
    const calculator = document.querySelector("#calculator");
    if (!calculator) return;
    event.preventDefault();
    calculator.open = true;
    calculator.scrollIntoView({ block: "start" });
    document.querySelector("#attempts").focus({ preventScroll: true });
  });
  draw();
})();
