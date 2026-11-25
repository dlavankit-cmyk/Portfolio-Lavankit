# Canvas frame clearing regression

Commit 46ee390 introduced the custom GhostPainter canvas. bot-avatars clears only a logical-size rectangle, while GhostPainter draws to a DPR-scaled backing store. At DPR > 1, earlier silhouette pixels survive outside the cleared rectangle. These are the apparent second hem and dome notch; no extra body path, fallback sprite or contact shadow was responsible.

Fix: clear the full backing store at identity before the avatar library draws. Body geometry, shading, expressions, gestures and input behavior are unchanged.

Reproduction: reuse a DPR=2 canvas across pitch changes, then compare against a fresh canvas at the final pose. Before: 4,595 differing channels. After: zero. Matrix covers all current picker hat/headphone combinations, both themes, DPR 1/2/4, and 16 changing pose/expression/hem frames per combination.

The scripts use the existing diagnostic canvas installation in /workspace/work/mascot-check. They compare fresh versus reused render output, not the uploaded screenshot. Screenshot IoU/color matching against the original upload has not been measured because that image is not exposed as a local file.
