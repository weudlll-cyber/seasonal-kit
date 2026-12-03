// The flag of one game from a parsed feed: false for anything the feed does not say.
export function testersOnlyFromSeason(feed, slug) {
    const flags = feed?.testersOnly;
    return flags !== undefined && Object.hasOwn(flags, slug) && flags[slug] === true;
}
export function testersOnlyWatcher(options) {
    const { reader, slug } = options;
    const maxAge = options.maxAgeMs ?? 60_000;
    const now = options.now ?? Date.now;
    // When the feed was last asked for, good answer or not: a failing website is not asked for
    // again within the window either.
    let askedAt = null;
    const current = async () => {
        if (askedAt === null || !(now() - askedAt < maxAge)) {
            askedAt = now();
            await reader.refresh();
        }
        const { feed, receivedAt } = reader.state();
        return { testersOnly: testersOnlyFromSeason(feed, slug), at: receivedAt };
    };
    return { current };
}
