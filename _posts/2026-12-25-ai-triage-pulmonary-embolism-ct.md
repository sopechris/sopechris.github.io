---
layout: note
draft_note: true
title: The AI did not read the scan faster. It moved it up the queue
seo_title: Does AI triage make pulmonary embolism CTs faster?
description: Three studies on AI triage of CT scans with a pulmonary embolism. In one the wait fell from days to minutes, in another nothing changed. The queue explains why.
permalink: /notes/ai-triage-pulmonary-embolism-ct/
date: 2026-12-25 10:00:00 +0100
papers:
  - authors: Topff L. and others,
    title: AI Tool for Detection and Worklist Prioritization Reduces Time to Diagnosis of Incidental Pulmonary Embolism at CT
    url: https://pmc.ncbi.nlm.nih.gov/articles/PMC10141443/
    where: "Radiology: Cardiothoracic Imaging, 2023"
    free: true
  - authors: Batra K. and others,
    title: Radiologist Worklist Reprioritization Using Artificial Intelligence
    url: https://doi.org/10.2214/AJR.22.28949
    where: American Journal of Roentgenology, 2023
  - authors: Schmuelling L. and others,
    title: Deep learning-based automated detection of pulmonary embolism on CT pulmonary angiograms
    url: https://doi.org/10.1016/j.ejrad.2021.109816
    where: European Journal of Radiology, 2021
---

A cancer centre in the Netherlands published a number that is hard to forget. When a chest CT showed a lung clot, a pulmonary embolism, that nobody was looking for, it took a median of **7,714 minutes** to detect it and tell someone. That is more than five days. With an AI tool marking the suspicious scans and moving them up the list, it took **87**.

It sounds like a story about a clever model. I think it is a story about a queue. A medical centre in Dallas measured the two parts separately. With a similar tool, the average wait of a scan with a clot went from 33 minutes to 21. Reading it took 26 minutes before, and 26 minutes after.

{% include chart-queue.html %}

Change the setting and the result can vanish. A hospital in Switzerland put a similar tool to work on the scans of its emergency department. Nine months later it found no significant change in how fast the scans were read, reported or acted on.

My master’s thesis is about reading a CT while it is still being taken, so I want this kind of tool to work. These papers changed the order of my questions. Before asking how good the model is, I ask **how long a scan waits and who is waiting for it**. If the answer is ten minutes, the model is not the problem to solve.
