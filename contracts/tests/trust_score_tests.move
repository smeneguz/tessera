#[test_only]
module tessera::trust_score_tests;

use std::string;
use iota::test_scenario;
use iota::clock;
use tessera::trust_score;

#[test]
fun test_score_calculation() {
    // 1 trade, $50,000 volume, 24h avg time, 0 disputes
    let score = trust_score::calculate_score(1, 5000000, 24, 0);
    // base_score = min(1*100, 400) = 100
    // volume_score = min(5000000/100000, 200) = min(50, 200) = 50
    // speed_score = max(200 - 24, 0) = 176
    // reliability_score = 200 - (0*2) = 200
    // total = 100 + 50 + 176 + 200 = 526
    assert!(score == 526);
}

#[test]
fun test_score_calculation_max() {
    // 10 trades, $50M volume, 0h avg time, 0 disputes
    let score = trust_score::calculate_score(10, 50000000, 0, 0);
    // base_score = min(10*100, 400) = 400
    // volume_score = min(50000000/100000, 200) = min(500, 200) = 200
    // speed_score = max(200 - 0, 0) = 200
    // reliability_score = 200 - 0 = 200
    // total = 400 + 200 + 200 + 200 = 1000
    assert!(score == 1000);
}

#[test]
fun test_score_calculation_with_disputes() {
    // 2 trades, $100K volume, 48h avg, 50 bps dispute rate
    let score = trust_score::calculate_score(2, 10000000, 48, 50);
    // base_score = min(2*100, 400) = 200
    // volume_score = min(10000000/100000, 200) = min(100, 200) = 100
    // speed_score = max(200 - 48, 0) = 152
    // reliability_score = 200 - (50*2) = 100
    // total = 200 + 100 + 152 + 100 = 552
    assert!(score == 552);
}

#[test]
fun test_score_calculation_slow_high_disputes() {
    // 1 trade, $10K volume, 250h avg, 150 bps disputes
    let score = trust_score::calculate_score(1, 1000000, 250, 150);
    // base_score = min(1*100, 400) = 100
    // volume_score = min(1000000/100000, 200) = min(10, 200) = 10
    // speed_score = max(200 - 250, 0) = 0
    // reliability_score = 200 - (150*2) = 200 - 300 → 0 (clamped)
    // total = 100 + 10 + 0 + 0 = 110
    assert!(score == 110);
}

#[test]
fun test_mint_and_read_score() {
    let admin = @0xA;
    let entity = @0xB;
    let mut scenario = test_scenario::begin(admin);

    {
        trust_score::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(admin);
    {
        let mut registry = scenario.take_shared<trust_score::ScoreRegistry>();
        let mut clock = clock::create_for_testing(scenario.ctx());
        clock::set_for_testing(&mut clock, 10000);

        let score_obj = trust_score::compute_and_mint_score(
            &mut registry,
            entity,
            1,          // trades_completed
            5000000,    // total_volume_usd ($50K in cents)
            24,         // avg_completion_time_hours
            0,          // dispute_rate_bps
            1,          // total_trades
            string::utf8(b"attestation_hash_abc"),
            &clock,
            scenario.ctx(),
        );

        assert!(trust_score::get_score(&score_obj) == 526);
        assert!(trust_score::get_entity(&score_obj) == entity);
        assert!(trust_score::get_trades_completed(&score_obj) == 1);
        assert!(trust_score::get_total_volume(&score_obj) == 5000000);
        assert!(trust_score::get_last_updated(&score_obj) == 10000);
        assert!(trust_score::get_total_scores_issued(&registry) == 1);

        trust_score::destroy_for_testing(score_obj);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    scenario.end();
}

#[test]
fun test_update_score() {
    let admin = @0xA;
    let entity = @0xB;
    let mut scenario = test_scenario::begin(admin);

    {
        trust_score::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(admin);
    {
        let mut registry = scenario.take_shared<trust_score::ScoreRegistry>();
        let mut clock = clock::create_for_testing(scenario.ctx());
        clock::set_for_testing(&mut clock, 10000);

        let mut score_obj = trust_score::compute_and_mint_score(
            &mut registry,
            entity,
            1, 5000000, 24, 0, 1,
            string::utf8(b"hash1"),
            &clock,
            scenario.ctx(),
        );

        assert!(trust_score::get_score(&score_obj) == 526);

        // Update with more trades
        clock::set_for_testing(&mut clock, 20000);
        trust_score::update_score(
            &mut score_obj,
            3,          // new_trades
            15000000,   // new_volume
            20,         // new_avg_time
            0,          // new_disputes
            3,          // new_total
            &clock,
            scenario.ctx(),
        );

        // base=300, volume=150, speed=180, reliability=200 = 830
        assert!(trust_score::get_score(&score_obj) == 830);
        assert!(trust_score::get_last_updated(&score_obj) == 20000);

        trust_score::destroy_for_testing(score_obj);
        clock::destroy_for_testing(clock);
        test_scenario::return_shared(registry);
    };

    scenario.end();
}
