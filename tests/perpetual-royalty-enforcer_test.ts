import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.0.0/index.ts';
import { assertEquals } from 'https://deno.land/std@0.90.0/testing/asserts.ts';

Clarinet.test({
    name: "Contract deployment and basic info",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get("deployer")!;
        
        let block = chain.mineBlock([
            Tx.contractCall("perpetual-royalty-enforcer", "get-contract-info", [], deployer.address),
        ]);
        
        assertEquals(block.receipts.length, 1);
        const result = block.receipts[0].result.expectOk().expectTuple();
        assertEquals(result['total-operations'], types.uint(0));
        assertEquals(result['paused'], types.bool(false));
    },
});

Clarinet.test({
    name: "Create and retrieve operation",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const wallet1 = accounts.get("wallet_1")!;
        
        let block = chain.mineBlock([
            Tx.contractCall(
                "perpetual-royalty-enforcer", 
                "create-operation", 
                [
                    types.buff(Buffer.from("test-operation-hash")),
                    types.uint(1000),
                    types.utf8("Advanced operation metadata")
                ], 
                wallet1.address
            ),
        ]);
        
        assertEquals(block.receipts.length, 1);
        block.receipts[0].result.expectOk().expectUint(1);
        
        let block2 = chain.mineBlock([
            Tx.contractCall("perpetual-royalty-enforcer", "get-operation", [types.uint(1)], wallet1.address),
        ]);
        
        const operation = block2.receipts[0].result.expectSome().expectTuple();
        assertEquals(operation['owner'], wallet1.address);
        assertEquals(operation['value'], types.uint(1000));
    },
});

Clarinet.test({
    name: "Admin functions and permissions",
    async fn(chain: Chain, accounts: Map<string, Account>) {
        const deployer = accounts.get("deployer")!;
        const wallet1 = accounts.get("wallet_1")!;
        
        let block = chain.mineBlock([
            Tx.contractCall("perpetual-royalty-enforcer", "set-config", [types.ascii("max-operations"), types.uint(100)], deployer.address),
        ]);
        
        block.receipts[0].result.expectOk().expectBool(true);
        
        let block2 = chain.mineBlock([
            Tx.contractCall("perpetual-royalty-enforcer", "get-config", [types.ascii("max-operations")], wallet1.address),
        ]);
        
        const config = block2.receipts[0].result.expectSome().expectTuple();
        assertEquals(config['value'], types.uint(100));
    },
});
