# Building the car: parts, stages and tips

Research for the build list and the tips (23 Sep 2026). Page fetches were blocked, so this rests on
search-result summaries; single-summary claims are M at best, and nothing here should be quoted
as a rule value. Rules differ by class and year, which is why no tip in the product states one.
**H** well supported, **M** one source or a guide, **J** engineering judgement.

## Parts and how they are made

| Part | Usually made by | Waits on |
|---|---|---|
| Body, nose, sidepods | CNC from the supplied foam block, usually cut from two sides | the machine slot, paint drying |
| Front and rear wings | Resin or filament print, sometimes part of the body | the printer, post-cure, glue |
| Wheels | Kit wheels in some classes; otherwise resin, nylon, filament or machined | print and cure, bearings arriving |
| Axles and bearings | Standard axles in some classes; miniature bearings bought in | a delivery |
| Wheel pods and supports | Printed, or part of the body | print, glue |
| Tether line guides | Bought or made; low-friction polymer | a delivery, glue |
| Cartridge chamber | Cut into the body from the pre-drilled hole | nothing: it comes with the body |
| Halo, helmet, cargo where required | Supplied or printed, bonded into a recess | parts supply, glue |
| Paint and decals | Primer, colour, clear coat; vinyl or waterslide decals | time between coats, full cure |

The body is usually the critical path: everything else bonds to it, and the machine sets what can
be made. Two inspection gates matter because sanding, glue and paint all change both size and
mass: measure and weigh after making, and again after finishing. The product's stages follow
this: design, CAD, checked (rules, fit and a teammate), made (then measured and weighed),
finished (then measured and weighed again), fitted, tested. A bought part skips CAD and finishing.

## Numbers the model can be checked against

- Drag for cars of this class is about 0.1 to 0.35 N at 20 to 28 m/s in published work (M) —
  [one CFD and tunnel study](https://engrxiv.org/preprint/view/5100/version/6837), [another](https://jaeds.uitm.edu.my/index.php/jaeds/article/view/77).
- A charged cartridge is about 29 g (one national regulation sets 29 ± 0.5 g), 8 g of it gas (M).
  The race model uses 21 g of shell and 8 g of gas.
- An independent point-mass model tuned to 1.0 to 1.2 s runs gives about 0.011 to 0.015 s a
  gram, 0.008 to 0.010 s for a tenth less drag at 0.25 N, and needs about 1.5 to 1.8 N·s of push,
  below the 2.1 N·s measured on a bench, which suggests losses at launch (J). SubOne's model,
  fitted to the sample team's runs, gives 0.014 s a gram and a push of about 1.5 N·s: consistent.
- At 70 to 80 km/h, 28 to 34 mm wheels turn at 11,000 to 15,000 rpm (calculation, H). A rolling
  wheel counts as 1.5 to 2 times its mass (physics, H).

## Sources behind the tips

Manufacturing: [post-curing resin prints](https://formlabs.com/eu/blog/introduction-post-curing-sla-3d-prints/),
[orientation and supports](https://formlabs.com/support/Model-Orientation/),
[minimum wall thickness](https://archive-media.formlabs.com/upload/formlabs-design-guide.pdf),
[filament print strength across layers](https://www.hubs.com/knowledge-base/how-does-part-orientation-affect-3d-print/),
[resins compared](https://www.hubs.com/knowledge-base/sla-3d-printing-materials-compared/),
[roundness of printed cylinders](https://pmc.ncbi.nlm.nih.gov/articles/PMC12473876/).
Finish: [time between coats](https://refinishgo.com/blogs/pro-tips/understanding-flash-times-between-coats).
Bearings: [cleaning bearings](https://www.instructables.com/How-To-PROPERLY-Clean-Your-Bearings/).
CFD: [a vehicle aerodynamics tutorial](https://www.simscale.com/docs/tutorials/aerodynamic-simulation-vehicle/).

The research also drew on the competition's own regulations and guides, team write-ups and
supplier pages. The product links none of them: the competition is named nowhere in it, and those
pages name it in their addresses. Tips that depend on the rules say to check your own class.

## Not verified

Current per-class values (minimum mass, dimensions, wheel and wing tests, guide loads), ground
clearance rules, bearing friction dry against oiled, paint mass per coat, and typical wheel masses.
