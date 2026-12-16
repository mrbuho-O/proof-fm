# Proof FM

[Play the four records](https://mrbuho-o.github.io/proof-fm/) made for [poidh bounty 1601](https://poidh.xyz/base/bounty/1601). Start with Calculator Blues, then switch the starting claim from 10674 to 10675. Listen for the change in the tune and watch the label redraw.

Each record uses real entries from [poidh](https://poidh.xyz) on Base. The public indexer provides two IDs per claim. The player displays the site's number and uses the contract's number for the music. We sorted the claims by ascending site ID on December 16, 2026 and kept the first eight, or all if fewer. Those snapshots stay fixed so a shared link can play the same arrangement later.

| Record | Bounty and source data | Prompt |
|---|---|---|
| Calculator Blues | [ChatEVM x poidh](https://indexer.poidh.xyz/api/v1/bounties/8453/1601) | chatevm x poidh |
| Dinner with Friends | [One Sentence Worth Knowing](https://indexer.poidh.xyz/api/v1/bounties/8453/1579) | one sentence |
| I Do Reflection | [Internet nostalgia machine](https://indexer.poidh.xyz/api/v1/bounties/8453/1585) | internet nostalgia |
| Paper Roast | [Thermal paper receipts](https://indexer.poidh.xyz/api/v1/bounties/8453/1604) | thermal paper |

## How a claim becomes a bar

Each claim sets the bass interval, kick pattern and hi-hat accents for one bar. The starting claim also sets the seed for [ChatEVM](https://chatevm.abxfs.app/), a language model by ryley-o.eth that runs on [Ethereum mainnet](https://etherscan.io/address/0x3165ad535cfde975687fcb1999a7b6f8e9b1c6d0). For these records the seed is 8453 times 10^12 plus the onchain bounty ID times 10^6 plus the starting claim's onchain ID.

The browser calls the model's replay function with the prompt and seed. Each character in the reply occupies an eighth note. Its character code plus the claim ID selects a pitch in a minor pentatonic scale. Spaces leave gaps. Punctuation lengthens notes. The label uses the first 32 steps of that same score. The browser synthesizes stereo audio and exports the same samples as a 24 kHz, 16-bit WAV.

## Check a result

Open Inspect this record for the exact call data. Replay on Ethereum sends a read-only eth_call to a public Ethereum node and compares the answer to the current track. The four starting replies were checked against two independent RPC endpoints. Changing the starting claim calls the model again. If the RPCs fail, the player keeps the previous record.

Open docs/index.html locally, or run python -m http.server 8000 --directory docs and visit http://localhost:8000. No build, wallet, signing or external audio files. The original four records work offline. Live remixes need an internet connection. No new contracts were deployed.

Original code and artwork by mrbuho-O, released under the MIT license. The bounty titles, claim identifiers and model replies come from the projects linked above.
