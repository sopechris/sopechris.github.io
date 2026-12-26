---
layout: note
draft_note: true
title: 187 alarms a day is not vigilance
seo_title: How many alarms does an ICU patient set off in a day?
description: Alarm fatigue in intensive care, counted. One study found 187 audible alarms per bed and day, and the number I would put on every monitoring dashboard.
permalink: /notes/icu-alarm-fatigue/
date: 2026-12-25 11:00:00 +0100
papers:
  - authors: Drew B. J. and others,
    title: Insights into the Problem of Alarm Fatigue with Physiologic Monitor Devices
    url: https://pmc.ncbi.nlm.nih.gov/articles/PMC4206416/
    where: PLOS ONE, 2014
    free: true
---

A team in San Francisco once recorded every alarm from the bedside monitors of 461 intensive care patients. In 31 days they counted 2,558,760. Only some of those made a sound, and that still left **187 audible alarms per bed, per day**. Of the heart rhythm alarms they checked one by one, 88.8% were false.

{% include chart-ticks.html %}

It is tempting to read this as a story about bad algorithms. I read it as a story about a missing number. Each alarm can be defended on its own: a threshold, a beat that looked wrong. **What nobody designs is the total.**

I work with streams of data, where one more alert is always easy to justify and removing one never is. That is how a careful system ends up loud, and how people stop looking up. The opposite of a late alarm is not an early one. It is one that somebody still believes.

If I could put a single number on every monitoring dashboard, it would not be sensitivity. It would be how many alarms each person gets in a day, next to how long they take to act on one.
