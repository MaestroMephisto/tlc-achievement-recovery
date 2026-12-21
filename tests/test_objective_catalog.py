import copy
import unittest

import tlc_achievement_recovery as recovery
import tlc_objective_catalog as objectives


class ObjectiveCatalogTests(unittest.TestCase):
    def setUp(self):
        self.catalog = objectives.load_catalog()

    def entry(self, catalog, identifier):
        return next(item for item in catalog["objectives"] if item["id"] == identifier)

    def test_counts_and_report(self):
        entries = self.catalog["objectives"]
        steam = [item for item in entries if item["category"] == "steam-base"]
        core = [item for item in entries if item["category"] == "ubisoft-core"]
        self.assertEqual(29, len(steam))
        dlc = [item for item in entries if item["category"] == "steam-dlc"]
        self.assertEqual(11, len(dlc))
        self.assertEqual(8, sum(item["coverage"] == "experimental" for item in dlc))
        self.assertTrue(all("repairId" not in item for item in dlc))
        self.assertEqual(6, sum(item["coverage"] == "supported" for item in steam))
        self.assertEqual(23, sum(item["coverage"] == "experimental" for item in steam))
        self.assertEqual(17, len(core))
        self.assertEqual({"mixologist", "silver-claw"},
                         {item["id"] for item in core if item["coverage"] == "supported"})
        self.assertEqual(15, sum(item["coverage"] == "unknown" and "repairId" not in item
                                 and "profile" not in item for item in core))
        self.assertEqual("ubisoft-core", self.entry(self.catalog, "wak-wak-tisane")["category"])
        lines = []
        objectives.report(self.catalog, emit=lines.append)
        self.assertEqual(57, sum(line.startswith("  ") for line in lines))

    def test_rejects_overstated_coverage_and_bad_references(self):
        mutations = (
            lambda c: c.update(schemaVersion=True),
            lambda c: self.entry(c, "time-served").update(repairId="time-served"),
            lambda c: self.entry(c, "time-served").update(coverage="unknown"),
            lambda c: self.entry(c, "remember-me").update(coverage="supported"),
            lambda c: self.entry(c, "air-dancer").pop("repairId"),
            lambda c: c["evidence"][0].update(objectiveId="missing-objective"),
            lambda c: c["evidence"][0].update(trialId="private save.zip"),
            lambda c: c["scope"].update(included=["steam-base", "steam-base"]),
            lambda c: self.entry(c, "time-served")["profile"]["steps"][0].update(id=2**53),
        )
        for mutate in mutations:
            changed = copy.deepcopy(self.catalog)
            mutate(changed)
            with self.assertRaises(recovery.RecoveryError):
                objectives.validate_catalog(changed)

    def test_warrior_within_profile_matches_the_inspector(self):
        warrior = self.entry(self.catalog, "warrior-within")
        self.assertEqual("experimental", warrior["coverage"])
        self.assertEqual(recovery.ATHRA, warrior["profile"]["quest"]["name"])


if __name__ == "__main__":
    unittest.main()
