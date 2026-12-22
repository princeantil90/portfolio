import { Icon } from '~/components/icon';
import { Loader } from '~/components/loader';
import { Transition } from '~/components/transition';
import { Link } from 'react-router';
import { forwardRef } from 'react';
import { classes } from '~/utils/style';
import styles from './button.module.css';

// Anything with a scheme (https:, mailto:, tel:), a pure in-page hash or a file (/cv.pdf) is a plain anchor.
function isExternalLink(href) {
  return (
    typeof href === 'string' &&
    (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#') || /\.[a-z0-9]{2,5}$/i.test(href))
  );
}

function isOffsite(href) {
  return typeof href === 'string' && /^https?:\/\//i.test(href);
}

export const Button = forwardRef(({ href, ...rest }, ref) => {
  if (isExternalLink(href) || !href) {
    return <ButtonContent href={href} ref={ref} {...rest} />;
  }

  return (
    <ButtonContent
      viewTransition
      as={Link}
      prefetch="intent"
      to={href}
      ref={ref}
      {...rest}
    />
  );
});

const ButtonContent = forwardRef(
  (
    {
      className,
      as,
      secondary,
      ghost,
      loading,
      loadingText = 'loading',
      icon,
      iconEnd,
      iconHoverShift,
      iconOnly,
      children,
      rel,
      target,
      href,
      disabled,
      ...rest
    },
    ref
  ) => {
    const isExternal = isOffsite(href);
    const defaultComponent = href ? 'a' : 'button';
    const isButton = !as && !href;
    const Component = as || defaultComponent;

    return (
      <Component
        className={classes(styles.button, className)}
        data-loading={loading}
        data-icon-only={iconOnly}
        data-secondary={secondary}
        data-ghost={ghost}
        data-icon={icon}
        href={href}
        rel={rel ?? (isExternal ? 'noopener noreferrer' : undefined)}
        target={target ?? (isExternal ? '_blank' : undefined)}
        disabled={disabled}
        type={isButton ? rest.type || 'button' : undefined}
        ref={ref}
        {...rest}
      >
        {!!icon && (
          <Icon
            className={styles.icon}
            data-start={!iconOnly}
            data-shift={iconHoverShift}
            icon={icon}
          />
        )}
        {!!children && <span className={styles.text}>{children}</span>}
        {!!iconEnd && (
          <Icon
            className={styles.icon}
            data-end={!iconOnly}
            data-shift={iconHoverShift}
            icon={iconEnd}
          />
        )}
        <Transition unmount in={loading}>
          {({ visible, nodeRef }) => (
            <Loader
              ref={nodeRef}
              className={styles.loader}
              size={32}
              text={loadingText}
              data-visible={visible}
            />
          )}
        </Transition>
      </Component>
    );
  }
);
