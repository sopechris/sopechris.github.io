---
layout: note
draft_note: true
title: The night is shorter than the alarm
seo_title: How long does an insulin pump take to detect an occlusion?
description: Ten insulin pump systems with a blocked tube took from about 4 hours to more than 41 to warn at 0.1 units an hour. Why that is physics, not a bug.
permalink: /notes/insulin-pump-occlusion-time/
date: 2026-12-25 12:00:00 +0100
closing: This is an opinion, not medical advice.
papers:
  - authors: Freckmann G. and others,
    title: Occlusion Detection Time in Insulin Pumps at Two Different Basal Rates
    url: https://pmc.ncbi.nlm.nih.gov/articles/PMC6154229/
    where: Journal of Diabetes Science and Technology, 2018
    free: true
---

Block the tube of an insulin pump, set it to a very low dose and wait. A team in Germany did exactly that with ten pump systems. At 0.1 units an hour, a rate often used in small children, the typical wait for the alarm went from **about 4 hours to more than 41**. The longest single run took 65 hours and 40 minutes. Across the two doses they tried, four runs ended without any alarm.

{% include chart-occlusion.html %}

Nothing in there is broken. The pump feels the blockage as pressure, and at a low dose there is very little flow to build that pressure with. Ten times less insulin meant roughly ten times more waiting. **The delay is physics, not a bug.**

That is what bothers me. We tend to judge an alarm by whether it rings. For a child who sleeps eight hours, an alarm that needs eleven is not an alarm. It is a note for the morning.

I worked on this problem in Houston, so I am not neutral. But the lesson travels well. If the quantity you watch moves slowly, a better threshold will not save you. And if a detector comes with an accuracy and no delay, it is only half described.

The authors end with simpler advice: do not trust that alarm blindly, and keep checking glucose.
