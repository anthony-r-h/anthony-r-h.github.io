(function(window, document) {
  'use strict';

  var headingSelector = 'h1, h2, h3, h4, h5, h6';
  var sectionIndex = 0;
  var sections = [];

  function refreshSections() {
    sections.slice().reverse().forEach(function(section) {
      var paragraph = section.content.querySelector('p, li');
      var style = window.getComputedStyle(paragraph || section.content);
      var lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
      var previewHeight = lineHeight * 5;
      var short = section.content.scrollHeight <= previewHeight + 1;
      var expanded = short || section.expanded;
      // Do not leave a subsection heading stranded at the preview's bottom edge.
      var top = section.content.getBoundingClientRect().top;
      Array.prototype.some.call(section.content.querySelectorAll(headingSelector), function(heading) {
        var bounds = heading.getBoundingClientRect();
        var offset = bounds.top - top;
        if (offset > 0 && offset < previewHeight && bounds.bottom - top + lineHeight > previewHeight) {
          previewHeight = Math.max(lineHeight, offset - parseFloat(window.getComputedStyle(heading).marginTop));
          return true;
        }
        return false;
      });
      section.content.style.setProperty('--section-preview-height', previewHeight + 'px');
      section.content.classList.toggle('is-preview', !expanded);
      section.content.inert = !expanded;
      section.button.disabled = short;
      section.button.classList.toggle('is-short', short);
      section.button.setAttribute('aria-expanded', String(expanded));
      section.control.hidden = short;
      section.control.setAttribute('aria-expanded', String(expanded));
      section.control.textContent = expanded ? 'Collapse section' : 'Expand section';
    });
  }

  function setExpanded(button, expanded) {
    sections.forEach(function(section) {
      if (section.button === button) section.expanded = expanded;
    });
    refreshSections();
  }

  function initializeSection(heading) {
    if (!heading.classList.contains('collapsed') && !heading.classList.contains('collapsible')) {
      return;
    }

    // Keep authored heading links usable rather than nesting them inside a button.
    if (heading.querySelector('a, button, input, select, textarea')) {
      console.warn('Collapsible headings must not contain interactive elements:', heading);
      return;
    }

    var level = Number(heading.tagName.slice(1));
    var content = document.createElement('div');
    var button = document.createElement('button');
    var label = document.createElement('span');
    var control = document.createElement('button');
    var controls = document.createElement('div');
    var sibling = heading.nextSibling;
    var next;

    do {
      sectionIndex += 1;
      content.id = 'post-section-' + sectionIndex;
    } while (document.getElementById(content.id));
    content.className = 'post-section-body';

    while (sibling) {
      if (sibling.nodeType === 1 && sibling.matches(headingSelector) &&
          Number(sibling.tagName.slice(1)) <= level) {
        break;
      }
      next = sibling.nextSibling;
      content.appendChild(sibling);
      sibling = next;
    }
    heading.parentNode.insertBefore(content, heading.nextSibling);

    button.type = 'button';
    button.className = 'post-section-toggle';
    button.setAttribute('aria-controls', content.id);
    label.className = 'post-section-label';
    while (heading.firstChild) {
      label.appendChild(heading.firstChild);
    }
    button.appendChild(label);
    heading.appendChild(button);
    control.type = 'button';
    control.className = 'post-section-more';
    control.setAttribute('aria-controls', content.id);
    controls.className = 'post-section-controls';
    controls.appendChild(control);
    heading.parentNode.insertBefore(controls, content.nextSibling);
    sections.push({ content: content, button: button, control: control,
      expanded: !heading.classList.contains('collapsed') });
    button.addEventListener('click', function() {
      setExpanded(button, button.getAttribute('aria-expanded') !== 'true');
    });
    control.addEventListener('click', function() {
      var expanded = control.getAttribute('aria-expanded') !== 'true';
      var returnToHeading = !expanded && heading.getBoundingClientRect().top < 0;
      setExpanded(button, expanded);
      if (returnToHeading) {
        button.focus({ preventScroll: true });
        heading.scrollIntoView({ block: 'start' });
      }
    });
    setExpanded(button, !heading.classList.contains('collapsed'));
  }

  function revealTarget(hash) {
    if (!hash || hash === '#') return null;

    var id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch (error) {
      console.warn('Section link has an invalid encoded fragment:', hash);
    }
    var target = document.getElementById(id);
    if (!target) return null;

    var heading = target.closest(headingSelector);
    var button = heading && heading.querySelector('.post-section-toggle');
    if (button) setExpanded(button, true);

    var parent = target.parentElement;
    while (parent) {
      if (parent.classList.contains('post-section-body')) {
        setExpanded(parent.previousElementSibling.querySelector('.post-section-toggle'), true);
      }
      parent = parent.parentElement;
    }
    return target;
  }

  function revealLocation() {
    var target = revealTarget(window.location.hash);
    if (target && target.closest('.post-body')) {
      window.requestAnimationFrame(function() {
        target.scrollIntoView();
      });
    }
  }

  function initializeSections() {
    Array.prototype.forEach.call(document.querySelectorAll('.post-body'), function(body) {
      Array.prototype.forEach.call(body.querySelectorAll(headingSelector), initializeSection);
    });
    if (!document.querySelector('.post-body .post-section-toggle')) return;
    window.addEventListener('resize', refreshSections);
    document.addEventListener('load', refreshSections, true);
    if (document.fonts) document.fonts.ready.then(refreshSections);

    // Reveal before the existing smooth-scroll handler calculates the target position.
    document.addEventListener('click', function(event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link = event.target.closest('a[href]');
      if (link && link.origin === window.location.origin &&
          link.pathname === window.location.pathname && link.search === window.location.search) {
        revealTarget(link.hash);
      }
    }, true);
    window.addEventListener('hashchange', revealLocation);
    revealLocation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeSections);
  } else {
    initializeSections();
  }
})(window, document);
