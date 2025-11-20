#!/usr/bin/env node
// Generates native SegWit (P2WPKH, bc1q...) addresses for Bitcoin mainnet.
// CSV columns: address,publicKeyHex,privateKeyWIF

const fs = require("fs");
const path = require("path");
const bitcoin = require("bitcoinjs-lib");
const tinysecp = require("tiny-secp256k1");
const { ECPairFactory } = require("ecpair");
const ECPair = ECPairFactory(tinysecp);
const { randomBytes } = require("node:crypto");

const countArg = process.argv[2];
const outFile = process.argv[3] || "btc_addresses.csv";
const count = Number.parseInt(countArg, 10);

if (!count || count < 1) {
  console.error("Usage: node gen-btc-p2wpkh.js <count> [outfile]");
  process.exit(1);
}

const network = bitcoin.networks.bitcoin;

const outPath = path.resolve(process.cwd(), outFile);
const ws = fs.createWriteStream(outPath, {
  flags: "w",
  encoding: "utf8",
  mode: 0o600,
});
ws.write("address,publicKeyHex,privateKeyWIF\n");

for (let i = 0; i < count; i++) {
  const keyPair = ECPair.makeRandom({ network, rng: randomBytes });
  const pubkey = Buffer.from(keyPair.publicKey); // <-- critical fix
  const wif = keyPair.toWIF();

  const { address } = bitcoin.payments.p2wpkh({ pubkey, network });
  ws.write(`${address},${pubkey.toString("hex")},${wif}\n`);
}

ws.end(() => {
  console.log(`✅ Wrote ${count} native SegWit addresses to ${outPath}`);
  console.log(
    "⚠️  Keep this CSV secret. Anyone with the WIF can spend the funds."
  );
});
