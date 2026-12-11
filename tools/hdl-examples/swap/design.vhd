-- Swapping two registers: signals versus variables
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity swap is
  port (
    clk, load : in  std_logic;
    p, q      : out unsigned(3 downto 0);  -- signals
    r, s      : out unsigned(3 downto 0)   -- variables
  );
end entity swap;

architecture rtl of swap is
  signal sp, sq : unsigned(3 downto 0);
begin
  -- signals: every right-hand side uses the old values,
  -- so the two really swap on each clock edge
  with_signals: process (clk)
  begin
    if rising_edge(clk) then
      if load = '1' then
        sp <= to_unsigned(3, 4);
        sq <= to_unsigned(5, 4);
      else
        sp <= sq;
        sq <= sp;
      end if;
    end if;
  end process;
  p <= sp;
  q <= sq;

  -- variables change at once, so the second line
  -- reads the value the first line has just written
  with_variables: process (clk)
    variable vr, vs : unsigned(3 downto 0);
  begin
    if rising_edge(clk) then
      if load = '1' then
        vr := to_unsigned(3, 4);
        vs := to_unsigned(5, 4);
      else
        vr := vs;
        vs := vr;
      end if;
      r <= vr;
      s <= vs;
    end if;
  end process;
end architecture rtl;
