# 03 · Construction — Security audit fixes

| Date       | Decision                                                    | Why                                                                                                           |
| ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | A deleted mark, removed after the erase                     | Keeping it forever would keep the room's name-based id; after the erase nothing is left to steal              |
| 2026-12-15 | Also refuse creating a room over the creator's own seat     | A second layer: the counter rule already refuses counting in a seat that exists                               |
| 2026-12-15 | 12-character id suffix, 8-character code                    | The code is typed by people; 8 is enough against the reads the daily pause allows                             |
| 2026-12-15 | Monthly cap of 15 million units                             | About ₹450, leaving room for one overshoot and reCAPTCHA's $8 tier under ₹1000                                |
| 2026-12-15 | Tab and CR alone stay defused in CSV cells                  | OWASP's list; the new rule only adds what comes after spaces                                                  |
| 2026-12-15 | Rules tests check that each refusal comes from the new rule | A first version passed for another reason (the fixture's moderator); removing each new guard now fails a test |
