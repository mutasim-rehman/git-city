# From directory to playable city

The [original brief](../../../README.md) describes a 3D visualization built on a notebook data pipeline and GitHub CSVs. The directory remains the product underneath the game. Visiting an address can reveal several residents, floors and projects. The world became a network of islands with roads, bridges, relief and pads. Driving, walking, helicopter travel, route planning, traffic, garage customization, cinema visits, radio, deliveries and timed activities make the directory explorable. The [audit](../01-REPOSITORY-AUDIT.md) records ownership at the pulled revision. Do not infer an exact chronology of those features from the audit.

## Owner decisions

Earlier attempts produced interchangeable procedural streets, dated graphics, excessive realism, shader-coated primitives and inconsistent styles. The owner asked for independent artistic alternatives, gameplay views across eight conditions, technical feasibility, then one genuinely playable proof before wider migration. They selected the third, comic-styled image. The choice fixes the visual target. The reasons below are the design team's interpretation of its strengths. Other concepts and the full original exploration conversation are unavailable here. Avoid inventing alternative approvals.

The distinctive promise is an inhabited place at human scale. The clock organizes a moving view, balconies shade usable space, a player stands out against active shops, and the mountains and water belong to that same city. Respect Pakistani street life and the varied identities of Islamabad, Karachi and Lahore. No reskin of every lot to a single historic building.

## Implementation history

- The pulled painterly baseline 7d15a3a changed layout and gameplay assumptions. Plans were re-audited against that revision. Preserve the newer addresses and road graph.
- A established the visual contract. B isolated preview rendering and proved marks, silhouettes, foliage, atlas and fallback under motion. Iterations addressed departure stalls and capture fidelity.
- C joined art to physical envelopes, directory, coupe and road ownership. Review exposed saved paint loss, unoccupied top bands and cross-street paint leaking into junctions. The accepted versions are regression fixtures.
- D connects those streets to everyday life, water and mountain terrain. v1 used disconnected setups. v2 established traversal but left P4 and motion proof open. v3 is submitted. See [state](06-CURRENT-STATE.md).

**Retain** the renderer, data, simulation, save contracts, routes and player choices. **Rebuild locally** the street kit, surface language, character silhouettes and physical proxies as one system. **Recommendation** prioritize readable nearby work and genuine interaction before more assets. **Open** hardware budgets, lettering review, global traffic alignment and eventual regional scope remain owner or specialist decisions.
