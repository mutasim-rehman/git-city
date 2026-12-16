# Independent review verification and remaining issues

Numbers, severity and reproduction refer to the 16 December review in GitCity-Testing/playtest-review. Evidence below is local Edge unless explicitly attributed. Partial means only part of the claim was observed. Pending checks are acceptance tests, not claims of success.

| ID | Severity and status | Original scenario and cause | Changes and verification |
|---|---|---|---|
|1|Critical, partial|eight-meters-sana.png shows 8 m. post.ts checks 5.8 m. PostScene already had a resident, but road.css hid the help strip.|Named goal, counter-facing exits, explicit key handoff. story.log shows Sana at 3 m and 50 stamps. Repeat by driving and walking.|
|2|Critical, confirmed|On spawn wait 9 s. road.css fades help permanently and disables pointer events.|Persistent clickable guidance. garage-drive.jpg shows the prompt after 9 s. Verify with new players.|
|3|Critical, partial|back-to-street and after-unstick show clipping. WalkerRig omitted poles and figures and underestimated counter depth.|Added stop geometry checks and adjusted boom. Still need swept tests on trees, stalls, streets and interiors.|
|4|High, confirmed in tuning|Hold W in Comet. StreetView used 43 m/s at 26 m/s².|Coastal car tuning reduced. free.log shows 19 m/s and braking to zero. Long routes need balancing.|
|5|High, partial|Map to Orchard selected a road lane and left the last leg unexplained.|CityCanvas uses the avenue centre at mail stops. arrival.jpg shows 11 m, then T reaches Sana. Verify other eight stops.|
|6|High, confirmed in code|Choose car, Drive. Relay intro only checked destination.|Garage parameter skips intro. See garage-drive.jpg. Verify each city and model.|
|7|High, partial|garage-map-panel shows clipping. Fixed panel offsets plus wide controls.|Constrained columns and scrollable controls. garage.jpg fits 1080 × 648. Narrow widths pending.|
|8|High, partial|walk-near-post shows similar silhouettes. WalkerRig already animates limbs. A still cannot establish lack of motion.|Recoloured residents and added names. Crowd animation and actual gait assessment pending.|
|9|High, confirmed|Pause far from car at 0 stamps. Post required 25.|Removed debit and disable condition. Test at distance with empty wallet.|
|10|Medium, confirmed|Expand Park guide. WorldExtras shares the tracker corner.|Moved below tracker and deferred during opening. Check expanded guide at small sizes.|
|11|Medium, confirmed|nav-route and before.jpg show no clear goal. Near destination projected under player, distant destinations outside SVG.|Minimap bearing cue. garage-drive.jpg shows eastward cue. Check missed turns.|
|12|High, partial|Clear opening and opaque 1/7. Relay already tracks district jobs separately.|Stories starts in rain, first handoff clears it and opens lit counter. District count labelled. No full chapter integration yet.|
|13|High, partial|Title, directory and tour competed at launch.|Shared world with Stories and Sandbox. free.log verifies switch. Place naming and content coherence pending.|
|14|Medium, partial|Garage values are relative. Four cars shared speed and acceleration.|Distinct values in cars.ts. Need six measured runs and explicit units.|
|15|Medium, confirmed in code|Climate advanced 0.0125 h per 500 ms.|Changed to 0.003. Check full evening and midday lighting.|
|16|Medium, unconfirmed locally|building-inspect shows blocked facade. Suspect foreground geometry in inspection camera.|Unchanged. Reproduce at same address, test clear view and repository interaction.|
|17|Low, unconfirmed locally|Review reports cropped signs and Hello. Exact sign assets and lake source unresolved.|Audit individual placements from map-open and shop references.|
|18|Medium, partial|Reload resets spawn. City mail already persisted in post1.|Validated fields, garage preferences and story checkpoint. resume.jpg shows 11 m and delivery 1. Exact pose, garage URL reload and invalid save suite pending.|
|19|Low, partial|R shows off, scene starts clear. Playback not established.|Stories weather change tested visually. Radio remains opt-in. Listen on hardware.|
|20|Medium, partial|H/F/B on foot have state requirements. traversal.txt confirms flight and kite from car.|Added refusal messages. Verify shuttle boarding and exits. Keyboard automation does not establish pointer lock or sound.|
