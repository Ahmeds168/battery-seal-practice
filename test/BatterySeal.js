const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("BatterySeal", function () {
    it("stores the submitted hash for version 1 of B-18", async function () {
  const seal = await ethers.deployContract("BatterySeal");
  await seal.waitForDeployment();

  const batteryId = ethers.id("B-18");
  const reportBytes = ethers.toUtf8Bytes("Battery B-18 measured 48 volts.");
  const submittedHash = ethers.keccak256(reportBytes);

  const tx = await seal.publish(batteryId, submittedHash);
  await tx.wait();

  const version1 = await seal.getVersion(batteryId, 1);
  expect(version1.hash).to.equal(submittedHash);
expect(version1.isCurrent).to.equal(true);

});

  it("deploys the contract on the local network", async function () {
    const seal = await ethers.deployContract("BatterySeal");
    await seal.waitForDeployment();

    const address = await seal.getAddress();
    const deployedCode = await ethers.provider.getCode(address);

    expect(deployedCode).to.not.equal("0x");
  });



  it("supersedes version 1 when version 2 is published for B-18", async function () {
  const seal = await ethers.deployContract("BatterySeal");
  await seal.waitForDeployment();

  const batteryId = ethers.id("B-18");
  const firstTx = await seal.publish(batteryId, ethers.id("First report"));
  await firstTx.wait();

  const secondTx = await seal.publish(batteryId, ethers.id("Corrected report"));
  await secondTx.wait();

  const version1 = await seal.getVersion(batteryId, 1);
  expect(version1.isCurrent).to.equal(false);

  const version2 = await seal.getVersion(batteryId, 2);
  expect(version2.isCurrent).to.equal(true);
  expect(version1.hash).to.equal(ethers.id("First report"));
});


});