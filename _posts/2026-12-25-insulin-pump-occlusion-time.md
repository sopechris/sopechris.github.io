---
layout: note
draft_note: true
title: The night is shorter than the alarm
seo_title: How long does an insulin pump take to detect an occlusion?
description: Ten insulin pump systems with a blocked tube took from about 4 hours to more than 40 to warn at 0.1 units an hour. Why I would follow the trend.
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

Block the tube of an insulin pump, set it to a very low dose and wait. A team in Germany did exactly that with ten pump systems. At 0.1 units an hour, a rate often used in children, the typical wait for the alarm went from **about 4 hours to more than 40**.

{% include chart-occlusion.html %}

Part of that wait is physics. In the pumps I worked with, a small piston pushes the insulin and a sensor measures the force on it. When the tube is blocked the force goes up, and at a low dose it goes up slowly.

The other part surprised me when I got to Houston. The pump warned when the force passed a fixed limit, or when glucose was already very high. That was all. Yet you could see it coming long before. The force climbed towards the limit in different shapes, depending on how much insulin the person was taking. At night someone could lie on the pump or on its tube, and that made it harder to read. **But the trend was there, and the alarm was waiting for a number.**

The idea is not new. A [Medtronic patent from 2014](https://patents.google.com/patent/US8681010B2/en) already describes using the slope of the force to warn earlier. What is hard to get is the data to do it well. Sensors are unstable. People make mistakes when they record their own days, and a complicated device can leave whole days empty. All of that ends up in the signal.

We could build our alarm and test it only because we had a very good set of real recordings. **In health, a few people hold the real data, and that gives them a lot of power.**

The authors of the paper end with simpler advice: do not trust that alarm blindly, and keep checking glucose.
