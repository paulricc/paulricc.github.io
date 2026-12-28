---
layout: page
title: "Three movies to watch next"
permalink: /projects/movie-demo/
---

<p>Pick a movie. My <a href="https://github.com/paulricc/semrec">generative recommender</a> reads its Semantic ID and writes the IDs of three others.</p>

<div class="demo" id="movie-demo" data-src="{{ '/assets/data/movie-suggestions.json' | relative_url }}">
  <label for="movie-input">Movie</label>
  <div class="demo-field">
    <input id="movie-input" type="text" role="combobox" autocomplete="off" spellcheck="false"
           aria-expanded="false" aria-controls="movie-options" aria-autocomplete="list" placeholder="Loading movies…" disabled>
    <ul id="movie-options" role="listbox" aria-label="Movies" hidden></ul>
  </div>
  <p class="demo-examples" hidden>Or try</p>
  <div class="demo-results" aria-live="polite"></div>
  <noscript>This demo needs JavaScript.</noscript>
</div>

## Under the hood

The model is SmolLM2-135M, fine-tuned on the histories of 2,000 MovieLens users. The answers
were computed in advance, so the page only looks them up. It covers 120 movies for
now; the 1,000 watched most often in the training data are next.

A single movie is thin evidence. The model was trained on histories of up to 50, and with one
title to go on it falls back on movies everybody has seen. The lists here are therefore
re-ranked: from the model's 50 best candidates, I subtract half the log of each movie's view
count from its score. The metrics in the repository
and the [write-up](/projects/semrec/) are for the model without that step.

## Data

Suggestions are derived from [MovieLens 32M](https://grouplens.org/datasets/movielens/32m/) and
shared under [its licence](https://files.grouplens.org/datasets/movielens/ml-32m-README.html):
research use, redistribution under the same conditions, and no commercial use without
permission from GroupLens. Neither GroupLens nor the University of Minnesota endorses this demo.

F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and Context.
ACM Transactions on Interactive Intelligent Systems 5, 4: 19:1–19:19.
[doi.org/10.1145/2827872](https://doi.org/10.1145/2827872)

<script src="{{ '/assets/js/movie-demo.js' | relative_url }}" defer></script>
