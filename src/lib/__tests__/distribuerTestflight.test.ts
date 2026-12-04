import { describe, expect, it } from "vitest";
import { createVerify, generateKeyPairSync } from "node:crypto";
import { jetonApi, soumissionDejaFaite, trouverBuild } from "../../../scripts/distribuer-testflight.mjs";

// La distribution TestFlight aux testeurs externes (04/12/2026) : les calculs, sans réseau.
describe("distribuer un build TestFlight", () => {
  it("le jeton est un ES256 valide, signé avec la clé, pour l'API App Store Connect", () => {
    const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const jeton: string = jetonApi({ cleId: "CLE", emetteur: "EMET", clePrivee: privateKey.export({ type: "pkcs8", format: "pem" }), maintenant: 1000 });
    const [h, c, s] = jeton.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({ alg: "ES256", kid: "CLE", typ: "JWT" });
    expect(JSON.parse(Buffer.from(c, "base64url").toString())).toEqual({ iss: "EMET", iat: 1000, exp: 1900, aud: "appstoreconnect-v1" });
    const ok = createVerify("SHA256").update(`${h}.${c}`).verify({ key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url"));
    expect(ok).toBe(true);
  });

  it("retrouve le build par numéro ET par version", () => {
    const r = {
      data: [
        { id: "a", attributes: { version: "87" }, relationships: { preReleaseVersion: { data: { id: "v27" } } } },
        { id: "b", attributes: { version: "87" }, relationships: { preReleaseVersion: { data: { id: "v28" } } } },
      ],
      included: [
        { type: "preReleaseVersions", id: "v27", attributes: { version: "2.7" } },
        { type: "preReleaseVersions", id: "v28", attributes: { version: "2.8" } },
      ],
    };
    expect(trouverBuild(r, 87, "2.8")?.id).toBe("b");
    expect(trouverBuild(r, 88, "2.8")).toBeNull();
  });

  it("une soumission déjà faite n'est pas une erreur ; une autre, si", () => {
    expect(soumissionDejaFaite(409, { errors: [{ code: "ENTITY_ERROR.ALREADY_EXISTS" }] })).toBe(true);
    expect(soumissionDejaFaite(403, { errors: [{ code: "FORBIDDEN" }] })).toBe(false);
  });
});
