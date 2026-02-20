#!/bin/bash
set -e

echo "=== TESSERA DEPLOYMENT ==="

# 1. Ensure testnet environment
iota client switch --env testnet
echo "Active address: $(iota client active-address)"
echo "Balance:"
iota client gas

# 2. Build Move package
echo ""
echo "Building Move contracts..."
cd "$(dirname "$0")/../contracts"
iota move build

# 3. Run Move unit tests
echo ""
echo "Running Move unit tests..."
iota move test

# 4. Publish to testnet
echo ""
echo "Publishing to testnet..."
PUBLISH_OUTPUT=$(iota client publish --gas-budget 100000000 --json)
echo "$PUBLISH_OUTPUT"

# Extract package ID from publish output
PACKAGE_ID=$(echo "$PUBLISH_OUTPUT" | jq -r '.objectChanges[] | select(.type == "published") | .packageId')
echo ""
echo "============================================"
echo "PACKAGE_ID=$PACKAGE_ID"
echo "============================================"
echo ""
echo "Update frontend/src/config/constants.ts with this PACKAGE_ID"
echo "Verify on explorer: https://explorer.iota.org/object/$PACKAGE_ID?network=testnet"
