#[test_only]
module tessera::entity_registry_tests;

use std::string;
use iota::test_scenario;
use iota::clock;
use tessera::entity_registry;

#[test]
fun test_register_entity() {
    let admin = @0xA;
    let mut scenario = test_scenario::begin(admin);

    // Init
    {
        entity_registry::init_for_testing(scenario.ctx());
    };

    // Register entity
    scenario.next_tx(admin);
    {
        let mut clock = clock::create_for_testing(scenario.ctx());
        clock::set_for_testing(&mut clock, 1000);

        let profile = entity_registry::register_entity(
            string::utf8(b"Kenya Flowers Ltd"),
            string::utf8(b"LEI123456789"),
            0, // exporter
            string::utf8(b"KE"),
            &clock,
            scenario.ctx(),
        );

        assert!(entity_registry::get_entity_type(&profile) == 0);
        assert!(*entity_registry::get_name(&profile) == string::utf8(b"Kenya Flowers Ltd"));
        assert!(*entity_registry::get_country_code(&profile) == string::utf8(b"KE"));
        assert!(*entity_registry::get_legal_entity_id(&profile) == string::utf8(b"LEI123456789"));
        assert!(entity_registry::get_registered_at(&profile) == 1000);

        entity_registry::destroy_for_testing(profile);
        clock::destroy_for_testing(clock);
    };

    scenario.end();
}

#[test]
fun test_register_entity_and_transfer() {
    let user = @0xB;
    let mut scenario = test_scenario::begin(user);

    {
        entity_registry::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(user);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        entity_registry::register_entity_and_transfer(
            string::utf8(b"Milan Imports SpA"),
            string::utf8(b"LEI987654321"),
            1, // importer
            string::utf8(b"IT"),
            &clock,
            scenario.ctx(),
        );
        clock::destroy_for_testing(clock);
    };

    // Verify entity is owned by user
    scenario.next_tx(user);
    {
        let profile = scenario.take_from_sender<entity_registry::EntityProfile>();
        assert!(entity_registry::get_entity_type(&profile) == 1);
        assert!(*entity_registry::get_name(&profile) == string::utf8(b"Milan Imports SpA"));
        scenario.return_to_sender(profile);
    };

    scenario.end();
}

#[test]
fun test_get_entity_info() {
    let user = @0xD;
    let mut scenario = test_scenario::begin(user);

    scenario.next_tx(user);
    {
        let mut clock = clock::create_for_testing(scenario.ctx());
        clock::set_for_testing(&mut clock, 2000);

        let profile = entity_registry::register_entity(
            string::utf8(b"Logistics Corp"),
            string::utf8(b"LEI555"),
            2,
            string::utf8(b"DE"),
            &clock,
            scenario.ctx(),
        );

        let (name, lei, etype, country, ts) = entity_registry::get_entity_info(&profile);
        assert!(name == string::utf8(b"Logistics Corp"));
        assert!(lei == string::utf8(b"LEI555"));
        assert!(etype == 2);
        assert!(country == string::utf8(b"DE"));
        assert!(ts == 2000);

        entity_registry::destroy_for_testing(profile);
        clock::destroy_for_testing(clock);
    };

    scenario.end();
}

#[test, expected_failure(abort_code = tessera::entity_registry::EInvalidEntityType)]
fun test_register_invalid_entity_type() {
    let user = @0xC;
    let mut scenario = test_scenario::begin(user);

    scenario.next_tx(user);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        let profile = entity_registry::register_entity(
            string::utf8(b"Invalid"),
            string::utf8(b"LEI000"),
            5, // invalid type
            string::utf8(b"XX"),
            &clock,
            scenario.ctx(),
        );
        entity_registry::destroy_for_testing(profile);
        clock::destroy_for_testing(clock);
    };

    scenario.end();
}
