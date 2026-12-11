<?php

declare(strict_types=1);

/**
 * The life form research effects data is not on disk where the page reads it.
 * The effects mode has no fallback to calculate without it, so nothing catches
 * it on the way up.
 */
class LfEffectsDataException extends RuntimeException
{
}
