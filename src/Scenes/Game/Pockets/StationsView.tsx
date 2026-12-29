import { CSSProperties, useContext, useRef } from "react";
import { useLanguage } from "../../../Locale/Registry";
import { CardProps, getCardUrl, getSelectorCardClass } from "../CardView";
import { GameStateContext } from "../GameScene";
import { getLocalizedCardName } from "../GameStringComponent";
import { getCard, getCardImage } from "../Model/GameTable";
import { useSelectorConfirm } from "../Model/SelectorConfirm";
import useCardOverlay from "../Model/UseCardOverlay";
import { PocketProps } from "./PocketView";
import "./Style/StationsView.css";

function StationCardView({ card }: CardProps) {
    const { table, selector } = useContext(GameStateContext);
    const { handleClickCard } = useSelectorConfirm();
    const language = useLanguage();

    const divRef = useRef<HTMLDivElement>(null);
    const cardImage = getCardImage(card) ?? { image: 'backface/station' };
    const cardName = cardImage.name ? getLocalizedCardName(language, cardImage.name) : undefined;
    
    useCardOverlay(cardImage, divRef);

    let style: CSSProperties | undefined;
    let classes = ['station-card'];

    if (card.animation.type === 'fading') {
        style = {
            '--duration': card.animation.duration + 'ms'
        } as CSSProperties;

        classes.push('card-animation', 'card-animation-fading');
        if (card.animation.fadeIn) {
            classes.push('card-animation-reverse');
        }
    } else {
        classes.push(getSelectorCardClass(table, selector, card))
    }
    
    return (
        <div ref={divRef} style={style} className={classes.join(' ')} onClick={handleClickCard(card)}>
            <img className='station-card-img' src={getCardUrl(cardImage.image)} alt={cardName} />
        </div>
    );
}

export default function StationsView({ cards }: PocketProps) {
    const { table } = useContext(GameStateContext);
    return <div className='stations-view'>
        { cards.map(id => <StationCardView key={id} card={getCard(table, id)} /> ) }
    </div>;
}