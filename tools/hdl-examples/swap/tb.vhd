-- Testbench: load 3 and 5, then let both try to swap
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity swap_tb is
end entity swap_tb;

architecture sim of swap_tb is
  signal clk        : std_logic := '0';
  signal load       : std_logic := '1';
  signal p, q, r, s : unsigned(3 downto 0);
begin
  dut: entity work.swap
    port map (clk => clk, load => load,
              p => p, q => q, r => r, s => s);

  clk  <= not clk after 5 ns;
  load <= '0' after 10 ns;

  watch: process (clk)
  begin
    if falling_edge(clk) then
      report "p=" & integer'image(to_integer(p))
        & " q=" & integer'image(to_integer(q))
        & "   r=" & integer'image(to_integer(r))
        & " s=" & integer'image(to_integer(s));
    end if;
  end process;
end architecture sim;
