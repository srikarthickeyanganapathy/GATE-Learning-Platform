import {parseChapters} from './chapter-schema';
import {memoryChapters} from './chapters-memory';
import {databaseCodeChapters} from './chapters-db-code';
import {algorithmsChapters} from './chapters-algorithms';
import {netTocChapters} from './chapters-net-toc';
import {languageChapters} from './chapters-language';

export const masteryChapters={
 ...parseChapters(memoryChapters,'High-Yield'),
 ...parseChapters(databaseCodeChapters,'High-Yield'),
 ...parseChapters(algorithmsChapters,'High-Yield'),
 ...parseChapters(netTocChapters,'High-Yield'),
 ...parseChapters(languageChapters,'High-Yield'),
};
