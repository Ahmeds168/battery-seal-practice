# Battery Seal

Battery Seal is a Solidity practice project for checking the integrity and version history of battery service reports. A technician can issue a corrected report while a buyer can still check an earlier copy against its original hash.

The application keeps the report file off-chain. The contract records a hash for each version under a battery ID and tracks which version is current. The tests use short text samples in place of files.

**Project status:** Local Hardhat prototype. Publishing is open to every address. Anyone who knows a battery ID can supersede its current report. A matching hash establishes that the supplied bytes match a recorded digest. It does not authenticate the technician or validate the measurements.

[Quick start](#quick-start) · [Try it locally](#try-it-locally) · [Contract reference](#contract-reference) · [Tests](#tests) · [Roadmap](#roadmap)

## Quick start

The project has been run with Node.js 20.20.1 and npm. Install Git, Node.js and npm, then run the following commands from a terminal.

```bash
git clone https://github.com/Ahmeds168/battery-seal-practice.git
cd battery-seal-practice
npm ci
npx hardhat compile
npx hardhat test
```

The first compilation may download Solidity 0.8.19. Hardhat runs the tests on a local network using its development accounts. You can run the suite without a wallet, a seed phrase, an RPC key or real funds.

The expected result for the current suite is **3 passing**. Use `npx hardhat test` because the `npm test` script in this repository is still the npm placeholder.

## How versioning works

Consider battery **B-18**. Its first report says 48 volts. A technician corrects the reading to 49 volts and publishes a second report. The contract keeps both hashes.

| Action | B-18, version 1 | B-18, version 2 | B-19, version 1 |
| --- | --- | --- | --- |
| Publish the first B-18 report | Current | — | — |
| Publish the first B-19 report | Current | — | Current |
| Publish the correction for B-18 | Superseded | Current | Current |

Each battery has its own counter, starting at version 1. A dash indicates that the version has yet to be published.

A buyer with the original 48-volt report can ask two separate questions.

1. **Does this file match version 1?** Hash the received bytes using the same algorithm as the publisher. Compare the result with the stored hash for B-18, version 1.
2. **Is version 1 current?** Read its `isCurrent` flag. After the correction, the original file still matches version 1 and the flag is `false`.

## Try it locally

Start a Hardhat console from the project directory.

```bash
npx hardhat console
```

Run the following snippets in the same console session. The default local network is temporary, so closing the console ends this demonstration.

### 1. Deploy and publish a report

```js
const seal = await ethers.deployContract("BatterySeal");
await seal.waitForDeployment();

const batteryId = ethers.id("B-18");
const original = ethers.toUtf8Bytes("Battery B-18 measured 48 volts.");
const firstHash = ethers.keccak256(original);

const firstTx = await seal.publish(batteryId, firstHash);
await firstTx.wait();
```

### 2. Publish a correction for the same battery

```js
const corrected = ethers.toUtf8Bytes("Battery B-18 measured 49 volts.");
const secondHash = ethers.keccak256(corrected);

const secondTx = await seal.publish(batteryId, secondHash);
await secondTx.wait();
```

### 3. Check both records and try a mismatched file

```js
const v1 = await seal.getVersion(batteryId, 1);
const v2 = await seal.getVersion(batteryId, 2);

console.log(v1.hash === ethers.keccak256(original));  // true
console.log(v1.isCurrent);                           // false
console.log(v2.hash === ethers.keccak256(corrected)); // true
console.log(v2.isCurrent);                           // true
console.log(v2.hash === ethers.keccak256(original));  // false
```

The final comparison simulates someone presenting the original file as version 2. The mismatch tells the buyer that the file differs from the one recorded for that version.

### Using a real PDF

For a PDF, hash the raw file bytes. In the same console, replace the example path with a local file path.

```js
const fs = require("node:fs");
const pdfBytes = fs.readFileSync("./report.pdf");
const pdfHash = ethers.keccak256(pdfBytes);
```

Use the same byte-level calculation when verifying the file. Re-exporting a PDF can change its bytes even if the visible text looks identical. The contract accepts a caller-supplied `bytes32` value, so the application must consistently use the chosen hashing algorithm. These examples use Keccak-256.

## Contract reference

The [BatterySeal contract](contracts/BatterySeal.sol) exposes two functions.

| Function | Behavior |
| --- | --- |
| `publish(bytes32 batteryId, bytes32 submittedHash)` | Writes a new version, marks the previous version as superseded when one exists, and advances the battery’s counter. Returns no value. |
| `getVersion(bytes32 batteryId, uint256 versionNumber)` | Reads a specific version and returns a `Version` struct with `bytes32 hash` and `bool isCurrent`. |

The contract stores each record in `versions[batteryId][versionNumber]`. A separate mapping, `latestVersionNumber[batteryId]`, tracks the last number assigned to that battery.

### Edge cases for application developers

- **Missing records.** An unknown battery, version 0 or an unpublished version returns a zero hash and `false`. A false flag alone cannot establish that a report was superseded.
- **Zero and repeated hashes.** The current implementation accepts both. A superseded record originally published with a zero hash is indistinguishable from a missing record through `getVersion`.
- **Version discovery.** The counter is private and `publish` emits no event. Callers need a known version number for lookups. The console example uses a fresh deployment with a predictable publication order.
- **Privacy.** Keep reports and personal data in application storage. Use an opaque battery identifier for real records. A predictable ID such as `B-18` can be guessed and hashed by others.

## Tests

Each test in [test/BatterySeal.js](test/BatterySeal.js) deploys a fresh contract. Run this file directly with `npx hardhat test test/BatterySeal.js`.

| Scenario | What the test checks |
| --- | --- |
| Deployment | The deployed address contains contract bytecode. |
| First publication | B-18 version 1 stores the submitted hash and is current. |
| Supersession | After a second publication, version 1 retains its original hash and becomes inactive. Version 2 is current. |

## Project files

| File | Purpose |
| --- | --- |
| [contracts/BatterySeal.sol](contracts/BatterySeal.sol) | Version storage, publication and lookup |
| [test/BatterySeal.js](test/BatterySeal.js) | JavaScript tests using ethers and Chai |
| [hardhat.config.js](hardhat.config.js) | Solidity compiler selection and ethers plugin |
| [package.json](package.json) | Hardhat 2.22.19, ethers 6.13.5, Hardhat ethers plugin 3.0.8 and Chai 4.5.0 |
| [package-lock.json](package-lock.json) | Dependency versions used by `npm ci` |

## Roadmap

- [ ] Add explicit checks for the second report’s hash and independent battery histories.
- [ ] Support revocation of the current report while preserving its hash and keeping earlier versions superseded.
- [ ] Restrict publication and revocation to authorized issuers and test unauthorized calls.
- [ ] Distinguish missing versions from published records and expose a way to discover version numbers.
- [ ] Connect an off-chain report store and a buyer-facing file verification interface.

## License metadata

The Solidity source declares MIT in its SPDX header. The npm package metadata lists ISC. A repository-wide license choice is pending.
