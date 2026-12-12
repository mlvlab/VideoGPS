<div align="center">

# VideoGPS: Navigating an Agent-Readable Video Map for Long-Video QA

<p>
  <img src="https://img.shields.io/badge/AAAI-2027-1a73e8?style=for-the-badge" alt="AAAI 2027">
  <a href="https://mlv.kaist.ac.kr/VideoGPS/"><img src="https://img.shields.io/badge/%F0%9F%8C%90%20Project-Page-2b4f9e?style=for-the-badge" alt="Project Page"></a>
  <img src="https://img.shields.io/badge/arXiv-coming%20soon-b31b1b?style=for-the-badge&logo=arxiv&logoColor=white" alt="arXiv (coming soon)">
  <img src="https://img.shields.io/badge/%F0%9F%A4%97%20Hugging%20Face-Maps%20%26%20Results%20coming%20soon-ffce1c?style=for-the-badge" alt="Hugging Face (coming soon)">
</p>

**[Seohyun Lee](https://www.seohyunleee.com/)<sup>1,\*</sup> &nbsp;
Joonmyung Choi<sup>2,\*</sup> &nbsp;
[Seoung Choi](https://choisw0823.github.io)<sup>1</sup> &nbsp;
Jonathan Minho Chung<sup>1</sup> &nbsp;
Chaehyeon Kim<sup>2</sup> &nbsp;
Sanghyeok Lee<sup>1</sup> &nbsp;
Noo-ri Kim<sup>3</sup> &nbsp;
Heera Kim<sup>3</sup> &nbsp;
[Hyunwoo J. Kim](https://www.hyunwoojkim.com/home)<sup>1,&dagger;</sup>**

<sup>1</sup> KAIST &nbsp;&nbsp; <sup>2</sup> Korea University &nbsp;&nbsp; <sup>3</sup> Hanwha Vision &nbsp;&nbsp;
<sub>(\* equal contribution &nbsp; &dagger; corresponding author)</sub>

<br>

<a href="https://mlv.kaist.ac.kr/VideoGPS/#video">
  <img src="docs/static/figures/teaser_preview.gif" width="85%" alt="Animated preview of the VideoGPS teaser video">
</a>

<p>
  <a href="https://mlv.kaist.ac.kr/VideoGPS/#video"><strong>▶ Watch the teaser video (1:49)</strong></a>
  &nbsp;·&nbsp;
  <a href="https://mlv.kaist.ac.kr/VideoGPS/#explorer">Explore a navigation</a>
</p>

</div>

> **TL;DR** — **VideoGPS** formulates long-video question answering as **navigation over a Navigable Video Map** instead of repeated query-based retrieval. A bottom-up pass builds a **Local Map** (clips) and a **World Map** (episodes), and a top-down pass adds a **Relation Map** (semantic links between episodes). Three agents then operate on the map: an **Anchor Agent** selects where to begin, a **Navigation Agent** identifies the evidence that is still missing and moves toward it, and a **Visual-Inspection Agent** inspects the localized source frames when needed.

<div align="center">
  <img src="docs/static/figures/fig2_overview.png" width="95%" alt="Overview of VideoGPS: the Navigable Video Map (Local, World and Relation Maps) and the Anchor, Navigation and Visual-Inspection Agents">
</div>

## News

- 🎉 VideoGPS is accepted to **AAAI 2027**.
- **Coming soon** — paper preprint, code, constructed Navigable Video Maps, and result files.

## Code

The code release is being prepared. Please check back soon, or visit the [project page](https://mlv.kaist.ac.kr/VideoGPS/).

## Citation

```bibtex
@inproceedings{lee2027videogps,
  title     = {VideoGPS: Navigating an Agent-Readable Video Map for Long-Video QA},
  author    = {Lee, Seohyun and Choi, Joonmyung and Choi, Seoung and Chung, Jonathan Minho and Kim, Chaehyeon and Lee, Sanghyeok and Kim, Noo-ri and Kim, Heera and Kim, Hyunwoo J.},
  booktitle = {Proceedings of the AAAI Conference on Artificial Intelligence},
  year      = {2027}
}
```
