---
layout: page
title: Projects
permalink: /projects/
wide: true
---

<div class="cards">

<article class="card">
<div markdown="1">
## Generative Recommender with Semantic IDs
*Python · PyTorch · Hugging Face · LLM fine-tuning · FastAPI · MLOps*

A small language model recommends what to watch next by writing the item's
identifier. Each movie gets a short Semantic ID learned from its content, and decoding is
constrained to items that exist. Compared against strong baselines on full-catalogue
ranking, with an LLM-as-judge grading whole recommendation lists.
</div>
<p class="card-links"><a href="/projects/movie-demo/">Try it</a>
<a href="/projects/semrec/">Read the write-up</a>
<a href="https://github.com/paulricc/semrec" target="_blank" rel="noopener">GitHub</a></p>
</article>

<article class="card">
<div markdown="1">
## Stock Price Forecasting with Time Series Neural Networks
*Python · PyTorch · LSTM · ARIMA · MLflow · MLOps*

Implemented the Time-series Neural Network from a 2023 paper and benchmarked it against
LSTM, ARIMA and a naive baseline on the STOXX Europe 600, at 1, 7 and 30 day horizons
and averaged over five seeds.
</div>
<p class="card-links"><a href="/projects/tnn-stoxx600/">Read the write-up</a>
<a href="https://github.com/paulricc/tnn-stoxx600-forecasting" target="_blank" rel="noopener">GitHub</a></p>
</article>

<article class="card">
<div markdown="1">
## Constrained MDP with Lagrangian Policy Gradient
*Python · PyTorch · Reinforcement learning · Constrained optimisation*

A primal-dual policy gradient agent that maximises reward under a budget on a secondary
cost. A dual variable adapts during training and drives the policy to feasible behaviour,
where the unconstrained baseline keeps violating the budget.
</div>
<p class="card-links"><a href="https://github.com/paulricc/cmdp-lagrangian" target="_blank" rel="noopener">GitHub</a></p>
</article>

</div>
