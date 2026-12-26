---
layout: note
draft_note: true
title: The AI did not read the scan faster. It moved it up the queue
seo_title: Does AI triage make pulmonary embolism CTs faster?
description: Three studies on AI triage of CT scans with a pulmonary embolism. In one the wait fell from days to minutes, in another nothing changed. Why I look at the wait.
permalink: /notes/ai-triage-pulmonary-embolism-ct/
date: 2026-12-25 10:00:00 +0100
papers:
  - authors: Topff L. and others,
    title: Artificial Intelligence Tool for Detection and Worklist Prioritization Reduces Time to Diagnosis of Incidental Pulmonary Embolism at CT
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

It sounds like a story about a clever model. It is a story about waiting. A medical centre in Dallas timed the waiting and the reading separately. With a similar tool, the average wait of a scan with a clot went from 33 minutes to 21. Reading it took about 26 minutes, before and after.

{% include chart-queue.html %}

Change the setting and the result can vanish. A hospital in Switzerland put a similar tool to work on the scans of its emergency department. Nine months later it found no significant change in how fast the scans were read, reported or acted on, or in how long the patients stayed there.

I still think it is worth doing, and the reason is the wait. In Spain, at least, hospitals are overloaded. Their emergency departments went from 25.9 million visits in 2013 to [31.2 million in 2022](https://www.sanidad.gob.es/gabinete/notasPrensa.do?id=6594). Time is precious there.

The person who was scanned is waiting too, and that wait brings anxiety. Researchers even have a word for the anxiety around a scan: [scanxiety](https://doi.org/10.1136/bmjopen-2020-043215). So what I ask of a tool like this is **how long a scan waits, and who is waiting for it**.

The idea for my master’s thesis starts there: a model that begins to read before the whole study is ready. I would also like to see it inside the scanner. A large model can teach a small one, which is called distillation, and a small one could run on the machine itself, so that manufacturers could include it. This already exists for <span class="nb">X-rays</span>. In 2019 the FDA cleared [a model from GE](https://www.gehealthcare.com/en/about/newsroom/press-releases/ge-healthcare-receives-fda-clearance-ai-algorithms-to-prioritize-critical-chest-x-ray-review) that runs on a mobile unit and alerts the radiologist when it suspects a collapsed lung.
