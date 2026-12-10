import { experience } from '../data/portfolio.js';

export default function ExperienceCard() {
  return (
    <div className="rail-band c-exp">
      <h2 className="card-title" id="experience-heading">Experience</h2>
      <ol className="timeline">
        {experience.map((item, index) => (
          <li className="tl-item" key={item.role}>
            <span className="tl-year">
              <span className={`tl-node${index === 0 ? ' is-live' : ''}`} aria-hidden="true" />
              {item.year}
            </span>
            <div className="tl-body">
              <h3>
                <span>{item.role}</span>
                {item.logo && (
                  <img
                    className="tl-logo"
                    src={item.logo}
                    alt=""
                    width="20"
                    height="20"
                    decoding="async"
                  />
                )}
              </h3>
              <p>{item.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
