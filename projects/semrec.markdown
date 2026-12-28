---
layout: page
title: "A 135M-parameter recommender that still loses to SASRec"
permalink: /projects/semrec/
---

I fine-tuned SmolLM2-135M to recommend movies by generating Semantic IDs, in the style of [TIGER](https://arxiv.org/abs/2305.05065), and compared it with SASRec and EASE. The first version reached less than half of SASRec's NDCG@10. Most of that gap came from how I had trained it. With that fixed, the model reaches 83% of SASRec's score, with about 240 times the parameters.

## Setup

The data is a 2,000-user subsample of [MovieLens-32M](https://grouplens.org/datasets/movielens/32m/), with 7,228 movies left after 5-core filtering. Each movie is encoded from its title, year, genres and user tags with bge-small, then quantised by a three-level RQ-VAE with 64 codes per level. A fourth code separates collisions. The language model first learns to map titles to codes and back, then to continue a user's history. Beam search runs over a trie of valid IDs, so it can't return a movie that doesn't exist.

Evaluation is leave-one-out with full ranking over the catalogue, and movies in the user's history are excluded for every model. SASRec is a single configuration (two layers, width 64) with full softmax and early stopping. EASE has its regularisation tuned on validation.

## 8,000 targets

In the first version I sampled four positions per user and made one pass, which gave 8,000 training targets out of a possible 312,000. SASRec predicts at every position, so it was seeing about 84,000 targets per epoch and training for at least 34 epochs. It also had 50 movies of context where the language model had 15.

NDCG@10 was 0.022 against SASRec's 0.048, averaged over three seeds each on 300 test users. The recommendations looked much like a popularity list: across those 300 users, the top 10s contained only 88 different movies.

Before spending more GPU time I ran a one-seed pilot with a two-layer transformer trained from scratch on a CPU. With sampled targets it scored 0.015 on validation. With the loss on every movie it scored 0.026 after one pass and 0.052 after four, against 0.048 for EASE. A tiny model with no pretraining had overtaken EASE on validation, so model size was not the first thing to fix.

I then retrained SmolLM2 with the loss on every movie, 50 movies of history and four passes. On the same 300 users NDCG@10 went from 0.022 to 0.044 (95% CI on the difference: 0.006 to 0.040), and the top 10s covered 887 movies. These changes went in together, so I can't say how much each one contributed.

[Lee et al.](https://arxiv.org/abs/2509.13648) report the same sensitivity on MovieLens-1M. Training TIGER only on each user's last item gives an NDCG@10 of 0.015, and training on every position gives 0.127. SASRec moves by a similar amount. A comparison between the two says little unless both are trained on the same targets.

## Results on all 2,000 users

| Model | Recall@10 | NDCG@10 | NDCG@10, tail targets | Catalogue coverage@10 |
|---|---|---|---|---|
| SASRec | 0.116 | 0.069 | 0.018 | 35.5% |
| Generative | 0.103 | 0.058 | 0.003 | 20.5% |
| EASE | 0.085 | 0.045 | 0.001 | 17.5% |
| Popularity | 0.038 | 0.020 | 0.000 | 0.5% |

*One seed per model. Over three seeds SASRec averages 0.070 ± 0.003 NDCG@10, which is the figure behind the 83%. Tail means outside the 20% most popular movies (645 of the 2,000 targets).*

The gap to SASRec is significant in a paired bootstrap over users (−0.0115, 95% CI −0.0203 to −0.0025). That test compares one training run of each, so it doesn't cover seed variance on the generative side. I didn't test the lead over EASE, and EASE is still ahead on Recall@50 (0.251 against 0.240).

The tail is where I would have expected content-derived IDs to help, since a rarely watched movie shares codes with similar popular ones. They didn't. Tail targets are 32% of the users and account for about 40% of the gap to SASRec. For the 53 targets with five or fewer training interactions, the generative model never put the right movie in its top 10.

I also can't say how much the semantic codes matter in the final model. Random codes did worse in the first version (0.013 against 0.022), but that was a single seed under the weak training setup, and I didn't repeat it.

Median latency for a single request on a T4 is 368 ms, against 2.7 ms for SASRec (measured on 12 requests). On this dataset I see no case for serving the generative model.

## Two bugs that looked like results

An early version ignored the user's history. I had initialised the new code tokens at the mean of the existing embeddings with very little noise, and after training they were still almost identical. The loss looked plausible. What exposed it was giving each user someone else's history: the loss didn't change. Matching the noise to the spread of the existing embeddings fixed it.

SASRec was broken too. Left padding produced attention rows with every position masked, which gave NaNs at inference, and with PyTorch's default embedding initialisation it didn't train on this data. Left alone, either problem would have made the generative model look better than it was.

## The LLM judge couldn't separate the models

I had Llama 3.1 8B grade the first version's recommendations for 40 users, without showing it the held-out movie. It gave the generative model and SASRec the same score, 3.80 out of 5, when one had less than half the NDCG@10 of the other. In pairwise comparisons between them, it gave the same verdict after I swapped the order only 25% of the time.

The summary statistic hid this. Kendall's tau between the judge and NDCG@10 was 0.70 over five systems, but one of those was a random list that everything beats. Without it, tau is 0.50 over four systems. The judge could spot random recommendations, and I wouldn't use it for anything finer.

## Running it on free hardware

The project started on an 8 GB MacBook Air, where the third seed kept running out of memory. I moved it to a free Colab T4, which can disconnect at any point. Each pipeline stage is identified by a hash of its config and inputs and copied to Google Drive when it finishes. During the main training phase, checkpoints go there about every ten minutes, so a lost session costs minutes. The T4 only emulates bf16, so training there runs in fp32.

The [code](https://github.com/paulricc/semrec), the [design decisions](https://github.com/paulricc/semrec/tree/main/docs/adr) and the [Colab notebook](https://github.com/paulricc/semrec/blob/main/notebooks/colab_dev.ipynb) are on GitHub. You can also [try the model](/projects/movie-demo/) on a movie of your choice.

*Data: F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and Context. ACM Transactions on Interactive Intelligent Systems 5, 4: 19:1–19:19. [doi.org/10.1145/2827872](https://doi.org/10.1145/2827872)*
