export const winkelwagenStyles: string = `
@import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");

:host {
    display: block;
    width: 100%;
    font-family: "Poppins", sans-serif;
}

*,
*::before,
*::after {
    box-sizing: border-box;
}

.winkelwagen-container {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(320px, 380px);
    align-items: start;
    gap: 2rem;
    max-width: 1180px;
    margin: 2rem auto;
    padding: 0 1.5rem;
}

.producten-sectie,
.overzicht-sectie {
    background: linear-gradient(180deg, #ffffff 0%, #f9fafb 100%);
    border: 1px solid #e8eaed;
    border-radius: 20px;
    box-shadow: 0 18px 45px rgba(15, 23, 42, 0.08);
}

.producten-sectie {
    padding: 1.5rem;
}

.producten-sectie h1 {
    font-size: 1.9rem;
    font-weight: 700;
    margin-bottom: 1rem;
    color: #1f2a38;
}

.product-lijst {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.winkelwagen-leeg {
    margin: 1rem 0 0;
    padding: 1.5rem;
    color: #6b7280;
    background: #ffffff;
    border: 1px dashed #d2d6dc;
    border-radius: 14px;
    text-align: center;
}

.Inloggen {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-top: 1.5rem;
    border: 1px solid #e0e0e0;
    border-radius: 12px;
    padding: 1rem;
    background: #ffffff;
}

.product-kaart {
    display: grid;
    grid-template-columns: 100px 1fr;
    gap: 1rem;
    align-items: center;
    border: 1px solid #e5e7eb;
    border-radius: 18px;
    padding: 1.25rem;
    background: #ffffff;
}

.product-kaart img {
    width: 100%;
    max-width: 100px;
    height: 100px;
    object-fit: cover;
    border-radius: 16px;
    border: 1px solid #e5e7eb;
}

.product-naam {
    font-weight: 700;
    font-size: 1rem;
    margin: 0 0 0.4rem;
}

.product-prijs {
    color: #1f4d36;
    font-weight: 700;
    font-size: 1rem;
    margin: 0;
}

.product-beschrijving,
.product-aantal {
    margin: 0.35rem 0;
    color: #555555;
}

.overzicht-sectie {
    border-radius: 20px;
    padding: 1.75rem;
    height: fit-content;
    position: sticky;
    top: 1.5rem;
}

.overzicht-sectie h2 {
    font-size: 1.6rem;
    font-weight: 700;
    margin-bottom: 1.25rem;
    color: #1f2a38;
}

.overzicht-rij {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 1rem;
    align-items: center;
    margin-bottom: 1rem;
    font-size: 0.95rem;
    color: #4b5563;
    padding: 0.85rem 0;
    border-bottom: 1px solid #f1f3f5;
}

.overzicht-totaal {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 1rem;
    font-weight: 700;
    background-color: #eef6ef;
    padding: 1rem 1.2rem;
    border-radius: 14px;
    margin: 1.5rem 0;
}

.loyalty-preview {
    display: inline-grid;
    grid-template-columns: auto auto;
    max-width: max-content;
    gap: 1rem;
    align-items: center;
    margin: 0 0 1.5rem;
    padding: 1rem 1.2rem;
    border: 2px solid #f2b705;
    border-radius: 14px;
    background:
        linear-gradient(135deg, #fff3a8 0%, #ffd84d 55%, #ffb703 100%);
    color: #4a2f00;
    font-size: 0.95rem;
    font-weight: 800;
    box-shadow:
        0 4px 0 #b77900,
        0 12px 22px rgba(183, 121, 0, 0.18);
}

.overzicht-punten {
    padding: 0.3rem 0.65rem;
    border-radius: 999px;
    background-color: #ffffff;
    color: #c2410c;
    white-space: nowrap;
    box-shadow: inset 0 0 0 2px rgba(194, 65, 12, 0.12);
}

.bestel-knop {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    padding: 1rem 1.1rem;
    background-color: #2d4a3e;
    color: #ffffff;
    border: none;
    border-radius: 14px;
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    cursor: pointer;
    transition: transform 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
    box-shadow: 0 12px 22px rgba(45, 74, 62, 0.18);
}

.bestel-knop:hover {
    background-color: #1f3329;
    transform: translateY(-1px);
}

.Inlog-knop {
    width: 100%;
    padding: 0.95rem 1rem;
    background-color: #3d5aba;
    color: #ffffff;
    border: none;
    border-radius: 14px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s ease, transform 0.2s ease;
    display: inline-flex;
    justify-content: center;
    text-decoration: none;
}

.Inlog-knop:hover {
    background-color: #2a3d8f;
    transform: translateY(-1px);
}

.product-info {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.product-aantal {
    margin: 0;
    font-size: 0.9rem;
    color: #2d4a3e;
    font-weight: 500;
}

.verwijder-knop {
    align-self: flex-start;
    border: 1px solid #f1b4b4;
    border-radius: 6px;
    background-color: #fff5f5;
    color: #8f1d1d;
    font-size: 0.85rem;
    font-weight: 600;
    padding: 0.45rem 0.7rem;
    cursor: pointer;
    transition: background-color 0.2s ease, border-color 0.2s ease;
}

.verwijder-knop:hover {
    background-color: #ffe6e6;
    border-color: #e38f8f;
}

.verwijder-acties {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.verwijder-bevestiging-tekst {
    margin: 0;
    color: #8f1d1d;
    font-size: 0.82rem;
    font-weight: 500;
}

.verwijder-annuleer-knop {
    border: 1px solid #cfcfcf;
    border-radius: 6px;
    background-color: #f7f7f7;
    color: #1f1f1f;
    font-size: 0.85rem;
    font-weight: 600;
    padding: 0.45rem 0.7rem;
    cursor: pointer;
    transition: background-color 0.2s ease, border-color 0.2s ease;
}

.verwijder-annuleer-knop:hover {
    background-color: #ececec;
    border-color: #bcbcbc;
}

.product-subtotaal {
    margin: 0;
    color: #1f3329;
    font-weight: 600;
}

.kortingscode-sectie {
    margin: 1rem 0;
    display: grid;
    gap: 0.45rem;
}

.kortingscode-label {
    font-size: 0.9rem;
    font-weight: 600;
    color: #1f1f1f;
}

.kortingscode-form {
    display: flex;
    gap: 0.5rem;
}

.kortingscode-input {
    flex: 1;
    border: 1px solid #d3d3d3;
    border-radius: 6px;
    padding: 0.55rem 0.7rem;
    font-family: "Poppins", sans-serif;
    font-size: 0.9rem;
}

.kortingscode-input:focus {
    outline: 2px solid #d8c56a;
    border-color: #d8c56a;
}

.kortingscode-knop {
    border: none;
    border-radius: 6px;
    padding: 0.55rem 0.8rem;
    background-color: #1f3329;
    color: #ffffff;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s ease;
}

.kortingscode-knop:hover {
    background-color: #2d4a3e;
}

.kortingscode-feedback {
    margin: 0;
    min-height: 1rem;
    font-size: 0.82rem;
}

.kortingscode-feedback.is-success {
    color: #1f5d35;
}

.kortingscode-feedback.is-error {
    color: #b42318;
}

.kortingscode-feedback.is-info {
    color: #555555;
}

.kortingscode-status {
    margin: 0;
    font-size: 0.82rem;
    color: #444444;
}

.overzicht-korting-rij {
    color: #1f5d35;
    font-weight: 600;
}

.overzicht-korting-bedrag {
    white-space: nowrap;
}

.betaling-pagina {
    grid-template-columns: minmax(320px, 380px) minmax(0, 1fr);
    max-width: 1100px;
    margin: 2rem auto;
    padding: 0 2rem;
}

.betaling-sectie {
    background: #fff;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    padding: 1.5rem;
}

.betaling-sectie h1 {
    font-size: 2rem;
    margin-bottom: 0.5rem;
}

.betaling-tekst {
    color: #555;
    margin-bottom: 1.5rem;
}

.betaling-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.betaling-form label {
    font-weight: 600;
    color: #333;
}

.betaling-form input {
    width: 100%;
    padding: 0.85rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #fbfbfb;
    font-family: "Poppins", sans-serif;
    font-size: 0.95rem;
    outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.betaling-form input:focus {
    border-color: #2d4a3e;
    box-shadow: 0 0 0 4px rgba(45, 74, 62, 0.08);
}

.betaling-overzicht {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.terug-knop {
    width: 100%;
    text-align: center;
    background-color: #3d5aba;
    border-radius: 6px;
    text-decoration: none;
    padding: 0.85rem;
    color: #fff;
    font-weight: 600;
}

.terug-knop:hover {
    background-color: #2a3d8f;
}

@media (max-width: 900px) {
    .winkelwagen-container {
        grid-template-columns: 1fr;
        padding: 0 1rem;
    }

    .overzicht-sectie {
        position: static;
    }

    .product-kaart {
        grid-template-columns: 1fr;
    }

    .loyalty-preview {
        grid-template-columns: 1fr;
        max-width: 100%;
    }
}
`;
