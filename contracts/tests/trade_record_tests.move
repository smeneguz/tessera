#[test_only]
module tessera::trade_record_tests;

use std::string;
use iota::test_scenario;
use iota::clock;
use tessera::trade_record;

#[test]
fun test_full_trade_lifecycle() {
    let exporter = @0xA;
    let importer = @0xB;
    let mut scenario = test_scenario::begin(exporter);

    // Init registry
    {
        trade_record::init_for_testing(scenario.ctx());
    };

    // Exporter initiates trade
    scenario.next_tx(exporter);
    {
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        let record = trade_record::initiate_trade(
            &mut registry,
            importer,
            string::utf8(b"Coffee"),
            5000000, // $50,000 in cents
            string::utf8(b"abc123hash"),
            &clock,
            scenario.ctx(),
        );

        assert!(trade_record::get_exporter(&record) == exporter);
        assert!(trade_record::get_importer(&record) == importer);
        assert!(trade_record::get_value_usd(&record) == 5000000);
        assert!(trade_record::get_status(&record) == 0); // initiated

        transfer::public_share_object(record);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    // Importer confirms payment
    scenario.next_tx(importer);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let clock = clock::create_for_testing(scenario.ctx());

        trade_record::confirm_payment(&mut record, &clock, scenario.ctx());

        assert!(trade_record::get_payment_confirmed(&record) == true);
        assert!(trade_record::get_status(&record) == 1); // payment confirmed

        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
    };

    // Exporter confirms delivery
    scenario.next_tx(exporter);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let clock = clock::create_for_testing(scenario.ctx());

        trade_record::confirm_delivery(&mut record, &clock, scenario.ctx());

        assert!(trade_record::get_goods_delivered(&record) == true);

        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
    };

    // Complete trade
    scenario.next_tx(exporter);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let mut clock = clock::create_for_testing(scenario.ctx());
        clock::set_for_testing(&mut clock, 5000);

        trade_record::complete_trade(&mut record, &mut registry, &clock, scenario.ctx());

        assert!(trade_record::get_status(&record) == 3); // completed
        assert!(trade_record::get_completed_at(&record) == 5000);
        assert!(trade_record::get_total_trades(&registry) == 1);
        assert!(trade_record::get_total_value(&registry) == 5000000);

        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
        test_scenario::return_shared(registry);
    };

    scenario.end();
}

#[test]
fun test_dispute_trade() {
    let exporter = @0xA;
    let importer = @0xB;
    let mut scenario = test_scenario::begin(exporter);

    {
        trade_record::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(exporter);
    {
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        let record = trade_record::initiate_trade(
            &mut registry,
            importer,
            string::utf8(b"Tea"),
            1000000,
            string::utf8(b"hash456"),
            &clock,
            scenario.ctx(),
        );

        transfer::public_share_object(record);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    // Dispute the trade
    scenario.next_tx(importer);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        trade_record::dispute_trade(&mut record, scenario.ctx());

        assert!(trade_record::get_status(&record) == 4); // disputed

        test_scenario::return_shared(record);
    };

    scenario.end();
}

#[test, expected_failure(abort_code = tessera::trade_record::ENotImporter)]
fun test_only_importer_can_confirm_payment() {
    let exporter = @0xA;
    let importer = @0xB;
    let mut scenario = test_scenario::begin(exporter);

    {
        trade_record::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(exporter);
    {
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        let record = trade_record::initiate_trade(
            &mut registry,
            importer,
            string::utf8(b"Flowers"),
            2000000,
            string::utf8(b"hash789"),
            &clock,
            scenario.ctx(),
        );

        transfer::public_share_object(record);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    // Exporter tries to confirm payment (should fail)
    scenario.next_tx(exporter);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let clock = clock::create_for_testing(scenario.ctx());

        trade_record::confirm_payment(&mut record, &clock, scenario.ctx());

        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
    };

    scenario.end();
}

#[test, expected_failure(abort_code = tessera::trade_record::ENotExporter)]
fun test_only_exporter_can_confirm_delivery() {
    let exporter = @0xA;
    let importer = @0xB;
    let mut scenario = test_scenario::begin(exporter);

    {
        trade_record::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(exporter);
    {
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        let record = trade_record::initiate_trade(
            &mut registry,
            importer,
            string::utf8(b"Flowers"),
            2000000,
            string::utf8(b"hashABC"),
            &clock,
            scenario.ctx(),
        );

        transfer::public_share_object(record);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    // Importer tries to confirm delivery (should fail — only exporter can)
    scenario.next_tx(importer);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let clock = clock::create_for_testing(scenario.ctx());

        trade_record::confirm_delivery(&mut record, &clock, scenario.ctx());

        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
    };

    scenario.end();
}

#[test, expected_failure(abort_code = tessera::trade_record::EPaymentNotConfirmed)]
fun test_cannot_complete_without_payment() {
    let exporter = @0xA;
    let importer = @0xB;
    let mut scenario = test_scenario::begin(exporter);

    {
        trade_record::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(exporter);
    {
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        let record = trade_record::initiate_trade(
            &mut registry,
            importer,
            string::utf8(b"Tea"),
            1000000,
            string::utf8(b"hashDEF"),
            &clock,
            scenario.ctx(),
        );

        transfer::public_share_object(record);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    // Try to complete without payment or delivery confirmation
    scenario.next_tx(exporter);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        trade_record::complete_trade(&mut record, &mut registry, &clock, scenario.ctx());

        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
        test_scenario::return_shared(registry);
    };

    scenario.end();
}

#[test, expected_failure(abort_code = tessera::trade_record::EInvalidStatus)]
fun test_cannot_dispute_completed_trade() {
    let exporter = @0xA;
    let importer = @0xB;
    let mut scenario = test_scenario::begin(exporter);

    {
        trade_record::init_for_testing(scenario.ctx());
    };

    // Initiate trade
    scenario.next_tx(exporter);
    {
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());

        let record = trade_record::initiate_trade(
            &mut registry,
            importer,
            string::utf8(b"Coffee"),
            3000000,
            string::utf8(b"hashGHI"),
            &clock,
            scenario.ctx(),
        );

        transfer::public_share_object(record);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    // Confirm payment
    scenario.next_tx(importer);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let clock = clock::create_for_testing(scenario.ctx());
        trade_record::confirm_payment(&mut record, &clock, scenario.ctx());
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
    };

    // Confirm delivery
    scenario.next_tx(exporter);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let clock = clock::create_for_testing(scenario.ctx());
        trade_record::confirm_delivery(&mut record, &clock, scenario.ctx());
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
    };

    // Complete trade
    scenario.next_tx(exporter);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        let mut registry = scenario.take_shared<trade_record::TradeRegistry>();
        let clock = clock::create_for_testing(scenario.ctx());
        trade_record::complete_trade(&mut record, &mut registry, &clock, scenario.ctx());
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(record);
        test_scenario::return_shared(registry);
    };

    // Try to dispute completed trade (should fail)
    scenario.next_tx(importer);
    {
        let mut record = scenario.take_shared<trade_record::TradeRecord>();
        trade_record::dispute_trade(&mut record, scenario.ctx());
        test_scenario::return_shared(record);
    };

    scenario.end();
}
