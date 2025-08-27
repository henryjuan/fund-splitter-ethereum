const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("FundSplitter", function () {
    let fundSplitter;
    let owner, recipient1, recipient2, user1, user2;
    let addresses;

    beforeEach(async function () {
        [owner, recipient1, recipient2, user1, user2, ...addresses] = await ethers.getSigners();

        const FundSplitter = await ethers.getContractFactory("FundSplitter");
        fundSplitter = await FundSplitter.deploy(
            recipient1.address,
            recipient2.address,
            owner.address
        );
        await fundSplitter.waitForDeployment();
    });

    describe("Deployment", function () {
        it("Should set the right owner", async function () {
            expect(await fundSplitter.owner()).to.equal(owner.address);
        });

        it("Should set the correct recipients", async function () {
            expect(await fundSplitter.recipient1()).to.equal(recipient1.address);
            expect(await fundSplitter.recipient2()).to.equal(recipient2.address);
        });

        it("Should revert if recipient1 is zero address", async function () {
            const FundSplitter = await ethers.getContractFactory("FundSplitter");
            await expect(
                FundSplitter.deploy(ethers.ZeroAddress, recipient2.address, owner.address)
            ).to.be.revertedWith("Recipient1 cannot be zero address");
        });

        it("Should revert if recipient2 is zero address", async function () {
            const FundSplitter = await ethers.getContractFactory("FundSplitter");
            await expect(
                FundSplitter.deploy(recipient1.address, ethers.ZeroAddress, owner.address)
            ).to.be.revertedWith("Recipient2 cannot be zero address");
        });

        it("Should revert if owner is zero address", async function () {
            const FundSplitter = await ethers.getContractFactory("FundSplitter");
            await expect(
                FundSplitter.deploy(recipient1.address, recipient2.address, ethers.ZeroAddress)
            ).to.be.revertedWithCustomError(FundSplitter, "OwnableInvalidOwner");
        });

        it("Should revert if recipients are the same", async function () {
            const FundSplitter = await ethers.getContractFactory("FundSplitter");
            await expect(
                FundSplitter.deploy(recipient1.address, recipient1.address, owner.address)
            ).to.be.revertedWith("Recipients must be different");
        });
    });

    describe("Fund Splitting", function () {
        const sendAmount = ethers.parseEther("1.0");

        it("Should split funds correctly 70/30", async function () {
            const recipient1BalanceBefore = await ethers.provider.getBalance(recipient1.address);
            const recipient2BalanceBefore = await ethers.provider.getBalance(recipient2.address);

            await user1.sendTransaction({
                to: await fundSplitter.getAddress(),
                value: sendAmount
            });

            const recipient1BalanceAfter = await ethers.provider.getBalance(recipient1.address);
            const recipient2BalanceAfter = await ethers.provider.getBalance(recipient2.address);

            const expectedAmount1 = sendAmount * 70n / 100n;
            const expectedAmount2 = sendAmount * 30n / 100n;

            expect(recipient1BalanceAfter - recipient1BalanceBefore).to.equal(expectedAmount1);
            expect(recipient2BalanceAfter - recipient2BalanceBefore).to.equal(expectedAmount2);
        });

        it("Should emit FundsReceived event", async function () {
            await expect(
                user1.sendTransaction({
                    to: await fundSplitter.getAddress(),
                    value: sendAmount
                })
            ).to.emit(fundSplitter, "FundsReceived")
                .withArgs(user1.address, sendAmount);
        });

        it("Should emit FundsSplit event", async function () {
            const expectedAmount1 = sendAmount * 70n / 100n;
            const expectedAmount2 = sendAmount * 30n / 100n;

            await expect(
                user1.sendTransaction({
                    to: await fundSplitter.getAddress(),
                    value: sendAmount
                })
            ).to.emit(fundSplitter, "FundsSplit")
                .withArgs(recipient1.address, expectedAmount1, recipient2.address, expectedAmount2);
        });

        it("Should handle zero amount transfers", async function () {
            await expect(
                user1.sendTransaction({
                    to: await fundSplitter.getAddress(),
                    value: 0
                })
            ).to.be.revertedWith("Amount must be greater than 0");
        });

        it("Should work with fallback function", async function () {
            const recipient1BalanceBefore = await ethers.provider.getBalance(recipient1.address);
            const recipient2BalanceBefore = await ethers.provider.getBalance(recipient2.address);

            await user1.sendTransaction({
                to: await fundSplitter.getAddress(),
                value: sendAmount,
                data: "0x1234"
            });

            const recipient1BalanceAfter = await ethers.provider.getBalance(recipient1.address);
            const recipient2BalanceAfter = await ethers.provider.getBalance(recipient2.address);

            const expectedAmount1 = sendAmount * 70n / 100n;
            const expectedAmount2 = sendAmount * 30n / 100n;

            expect(recipient1BalanceAfter - recipient1BalanceBefore).to.equal(expectedAmount1);
            expect(recipient2BalanceAfter - recipient2BalanceBefore).to.equal(expectedAmount2);
        });
    });

    describe("Pause Functionality", function () {
        const sendAmount = ethers.parseEther("1.0");

        it("Should allow owner to pause", async function () {
            await fundSplitter.connect(owner).pause();
            expect(await fundSplitter.paused()).to.be.true;
        });

        it("Should prevent non-owner from pausing", async function () {
            await expect(
                fundSplitter.connect(user1).pause()
            ).to.be.revertedWithCustomError(fundSplitter, "OwnableUnauthorizedAccount");
        });

        it("Should reject transfers when paused", async function () {
            await fundSplitter.connect(owner).pause();

            await expect(
                user1.sendTransaction({
                    to: await fundSplitter.getAddress(),
                    value: sendAmount
                })
            ).to.be.revertedWithCustomError(fundSplitter, "EnforcedPause");
        });

        it("Should allow transfers after unpausing", async function () {
            await fundSplitter.connect(owner).pause();
            await fundSplitter.connect(owner).unpause();

            const recipient1BalanceBefore = await ethers.provider.getBalance(recipient1.address);

            await user1.sendTransaction({
                to: await fundSplitter.getAddress(),
                value: sendAmount
            });

            const recipient1BalanceAfter = await ethers.provider.getBalance(recipient1.address);
            const expectedAmount1 = sendAmount * 70n / 100n;

            expect(recipient1BalanceAfter - recipient1BalanceBefore).to.equal(expectedAmount1);
        });
    });

    describe("Emergency Withdrawal", function () {
        const sendAmount = ethers.parseEther("2.0");

        it("Should allow owner to emergency withdraw when contract has balance", async function () {
            // Simulate contract having balance by sending ETH via low-level call that bypasses receive/fallback
            await ethers.provider.send("hardhat_setBalance", [
                await fundSplitter.getAddress(),
                "0x1BC16D674EC80000" // 2 ETH in hex
            ]);

            const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);
            const contractBalance = await ethers.provider.getBalance(await fundSplitter.getAddress());

            const tx = await fundSplitter.connect(owner).emergencyWithdraw();
            const receipt = await tx.wait();
            const gasUsed = receipt.gasUsed * receipt.gasPrice;

            const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);

            expect(ownerBalanceAfter + gasUsed - ownerBalanceBefore).to.equal(contractBalance);
            expect(await ethers.provider.getBalance(await fundSplitter.getAddress())).to.equal(0);
        });

        it("Should prevent non-owner from emergency withdrawal", async function () {
            await expect(
                fundSplitter.connect(user1).emergencyWithdraw()
            ).to.be.revertedWithCustomError(fundSplitter, "OwnableUnauthorizedAccount");
        });

        it("Should emit EmergencyWithdrawal event", async function () {
            // Set contract balance first
            await ethers.provider.send("hardhat_setBalance", [
                await fundSplitter.getAddress(),
                "0x1BC16D674EC80000" // 2 ETH in hex
            ]);
            
            const contractBalance = await ethers.provider.getBalance(await fundSplitter.getAddress());

            await expect(
                fundSplitter.connect(owner).emergencyWithdraw()
            ).to.emit(fundSplitter, "EmergencyWithdrawal")
                .withArgs(owner.address, contractBalance);
        });

        it("Should revert if no funds to withdraw", async function () {
            // Contract starts with 0 balance
            await expect(
                fundSplitter.connect(owner).emergencyWithdraw()
            ).to.be.revertedWith("No funds to withdraw");
        });
    });

    describe("Update Recipients", function () {
        it("Should allow owner to update recipients", async function () {
            await fundSplitter.connect(owner).updateRecipients(user1.address, user2.address);

            expect(await fundSplitter.recipient1()).to.equal(user1.address);
            expect(await fundSplitter.recipient2()).to.equal(user2.address);
        });

        it("Should prevent non-owner from updating recipients", async function () {
            await expect(
                fundSplitter.connect(user1).updateRecipients(user1.address, user2.address)
            ).to.be.revertedWithCustomError(fundSplitter, "OwnableUnauthorizedAccount");
        });

        it("Should emit RecipientsUpdated event", async function () {
            await expect(
                fundSplitter.connect(owner).updateRecipients(user1.address, user2.address)
            ).to.emit(fundSplitter, "RecipientsUpdated")
                .withArgs(user1.address, user2.address);
        });

        it("Should revert with zero addresses", async function () {
            await expect(
                fundSplitter.connect(owner).updateRecipients(ethers.ZeroAddress, user2.address)
            ).to.be.revertedWith("Recipient1 cannot be zero address");

            await expect(
                fundSplitter.connect(owner).updateRecipients(user1.address, ethers.ZeroAddress)
            ).to.be.revertedWith("Recipient2 cannot be zero address");
        });

        it("Should revert if recipients are the same", async function () {
            await expect(
                fundSplitter.connect(owner).updateRecipients(user1.address, user1.address)
            ).to.be.revertedWith("Recipients must be different");
        });
    });

    describe("View Functions", function () {
        it("Should return correct contract balance", async function () {
            const sendAmount = ethers.parseEther("1.0");
            
            // Set contract balance directly for testing view function
            await ethers.provider.send("hardhat_setBalance", [
                await fundSplitter.getAddress(),
                "0xDE0B6B3A7640000" // 1 ETH in hex
            ]);

            expect(await fundSplitter.getContractBalance()).to.equal(sendAmount);
        });

        it("Should return correct pending withdrawals", async function () {
            expect(await fundSplitter.getPendingWithdrawal(recipient1.address)).to.equal(0);
        });
    });

    describe("Gas Optimization", function () {
        it("Should use reasonable gas for fund splitting", async function () {
            const tx = await user1.sendTransaction({
                to: await fundSplitter.getAddress(),
                value: ethers.parseEther("1.0")
            });
            const receipt = await tx.wait();
            
            expect(receipt.gasUsed).to.be.lt(100000);
        });
    });
});